// POST /api/public/forms/[slug]/submissions
//
// Public form submission endpoint. Called by:
//   - The embedded form on Syncrolum landing pages (sites block "form")
//   - External sites embedding a form via copy-pasted HTML
//
// Pipeline:
//   1. Resolve the Form by its unique slug. 404 if not found or not published.
//   2. Rate-limit per IP per form (Redis-backed, 20/hour) to blunt abuse.
//   3. Validate the payload against the form's own field schema (required
//      fields present, email-typed fields look like emails).
//   4. Upsert a Contact when the payload carries an email we can
//      recognize (matches a `type: 'email'` field OR a field whose id/label
//      contains "email"). This is best-effort: a form without any email
//      field just lands as a FormSubmission attached to no Contact.
//   5. Insert the FormSubmission row.
//   6. Fire FORM_SUBMITTED automation + CONTACT_CREATED when a new contact
//      was created. These are fire-and-forget.
//   7. Respond with `thankYouText` so the caller UI can display it.
//
// No auth, no CSRF (public endpoint by design). The rate limiter is the
// trust boundary. A single bad actor can at most burn 20 rows/hour per IP.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { redis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { fireAutomations } from '@/lib/syncrolum/automations';

type FormField = {
  id: string;
  type: 'text' | 'email' | 'phone' | 'textarea';
  label: string;
  required?: boolean;
  placeholder?: string;
};

const Body = z.object({
  payload: z.record(z.string(), z.unknown()),
});

const RATE_WINDOW_SEC = 60 * 60;
const RATE_MAX = 20;

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

async function throttle(ip: string, slug: string): Promise<boolean> {
  if (!redis) return false;
  const key = `public:form-submit:${slug}:${ip}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, RATE_WINDOW_SEC);
  return count > RATE_MAX;
}

function looksLikeEmail(s: unknown): s is string {
  return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

// Extract first probable email + first probable phone + first probable name
// from the raw payload using the field schema as a hint. Falls back to key
// name heuristics for forms whose fields weren't typed properly.
function extractContactFields(payload: Record<string, unknown>, fields: FormField[]) {
  let email: string | null = null;
  let phone: string | null = null;
  let name: string | null = null;

  for (const f of fields) {
    const raw = payload[f.id];
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const val = raw.trim();
    if (!email && (f.type === 'email' || /email|mail/i.test(f.id) || /email|mail/i.test(f.label))) {
      if (looksLikeEmail(val)) email = val.toLowerCase();
    }
    if (!phone && (f.type === 'phone' || /phone|tel|mobile/i.test(f.id))) phone = val;
    if (!name && /name|nom|prenom|firstName|lastName/i.test(f.id)) name = val;
  }
  // Last-ditch: scan values for anything shaped like an email.
  if (!email) {
    for (const v of Object.values(payload)) {
      if (looksLikeEmail(v)) {
        email = v.toLowerCase();
        break;
      }
    }
  }
  return { email, phone, name };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { slug } = await params;

    const ip = clientIp(req);
    if (await throttle(ip, slug)) {
      return NextResponse.json(
        { error: 'TOO_MANY_SUBMISSIONS' },
        { status: 429, headers: { 'Retry-After': String(RATE_WINDOW_SEC) } },
      );
    }

    const form = await prisma.form.findUnique({
      where: { slug },
      select: {
        id: true,
        organizationId: true,
        name: true,
        fields: true,
        thankYouText: true,
        isPublished: true,
      },
    });
    if (!form || !form.isPublished) {
      return NextResponse.json({ error: 'FORM_NOT_FOUND' }, { status: 404 });
    }

    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }

    const fields = (form.fields as unknown as FormField[]) ?? [];

    // Validate required fields are present.
    const missing: string[] = [];
    for (const f of fields) {
      if (!f.required) continue;
      const v = parsed.data.payload[f.id];
      if (typeof v !== 'string' || !v.trim()) missing.push(f.id);
    }
    if (missing.length > 0) {
      return NextResponse.json(
        { error: 'MISSING_REQUIRED_FIELDS', fields: missing },
        { status: 400 },
      );
    }

    // Email-typed fields must look like emails if filled in.
    for (const f of fields) {
      const v = parsed.data.payload[f.id];
      if (f.type === 'email' && typeof v === 'string' && v.trim() && !looksLikeEmail(v)) {
        return NextResponse.json({ error: 'INVALID_EMAIL_FIELD', field: f.id }, { status: 400 });
      }
    }

    const extracted = extractContactFields(parsed.data.payload, fields);

    // Upsert Contact when we can find/make an email anchor.
    let contactId: string | null = null;
    let contactWasCreated = false;
    if (extracted.email) {
      const existing = await prisma.contact.findFirst({
        where: { organizationId: form.organizationId, email: extracted.email },
        select: { id: true },
      });
      if (existing) {
        contactId = existing.id;
        // Opportunistically fill phone/name if the row didn't have them.
        if (extracted.phone || extracted.name) {
          const updateData: Prisma.ContactUpdateInput = {};
          if (extracted.phone) updateData.phone = extracted.phone;
          if (extracted.name) {
            const parts = extracted.name.split(/\s+/, 2);
            const first = parts[0];
            if (first) updateData.firstName = first;
            if (parts.length > 1 && parts[1]) updateData.lastName = parts[1];
          }
          await prisma.contact.update({ where: { id: existing.id }, data: updateData });
        }
      } else {
        const parts = (extracted.name ?? '').split(/\s+/, 2);
        const created = await prisma.contact.create({
          data: {
            organizationId: form.organizationId,
            email: extracted.email,
            firstName: parts[0] ?? null,
            lastName: parts[1] ?? null,
            phone: extracted.phone ?? null,
            source: `form:${slug}`,
            stage: 'LEAD',
          },
          select: { id: true },
        });
        contactId = created.id;
        contactWasCreated = true;
      }
    }

    const submission = await prisma.formSubmission.create({
      data: {
        formId: form.id,
        contactId,
        payload: parsed.data.payload as Prisma.InputJsonValue,
        ip,
        userAgent: req.headers.get('user-agent') ?? null,
      },
      select: { id: true },
    });

    log.info('public form submission', {
      formId: form.id,
      submissionId: submission.id,
      contactId,
      contactWasCreated,
    });

    // Fire automations off the hot path.
    fireAutomations(form.organizationId, 'FORM_SUBMITTED', {
      formId: form.id,
      submissionId: submission.id,
      ...(contactId ? { contactId } : {}),
    });
    if (contactWasCreated && contactId) {
      fireAutomations(form.organizationId, 'CONTACT_CREATED', { contactId });
    }

    return NextResponse.json({
      ok: true,
      thankYouText: form.thankYouText ?? null,
    });
  });
}
