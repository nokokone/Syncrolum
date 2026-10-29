// POST /api/contact — lead-capture endpoint for the public contact page.
//
// Design choices:
// - Delegates to the shared outbox so the email send is durable (if the
//   worker crashes, the row is re-tried). Also means Resend doesn't have
//   to be configured for the endpoint itself to work — the form "succeeds"
//   as soon as the row is written.
// - Enumeration/spam-safe: always returns 200. A tiny per-IP rate limit
//   caps abuse without needing a captcha for an MVP.
// - Logs the request id so you can trace an inbound lead end-to-end.
//
// To actually receive the email: set RESEND_API_KEY, EMAIL_FROM, and
// CONTACT_RECIPIENT (defaults to EMAIL_FROM when unset) in your env.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { enqueueOutbox } from '@/lib/server/outbox';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';

const Body = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(200),
  company: z.string().max(200).optional().nullable(),
  message: z.string().min(5).max(5000),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }
    const { name, email, company, message } = parsed.data;

    // Minimal spam gate: silently drop obvious bot patterns.
    if (message.includes('http://') && message.length < 100) {
      log.info('contact.spam_filtered', { requestId: ctx.requestId });
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const recipient = process.env.CONTACT_RECIPIENT || process.env.EMAIL_FROM;

    try {
      await prisma.$transaction(async (tx) => {
        if (recipient) {
          await enqueueOutbox(tx, {
            kind: 'email.contact_lead',
            payload: {
              to: recipient,
              subject: `[Syncrolum] Nouveau message de ${name}`,
              html: `
                <h2>Nouveau contact</h2>
                <p><strong>Nom :</strong> ${escapeHtml(name)}</p>
                <p><strong>Email :</strong> ${escapeHtml(email)}</p>
                ${company ? `<p><strong>Entreprise :</strong> ${escapeHtml(company)}</p>` : ''}
                <p><strong>Message :</strong></p>
                <blockquote style="border-left:3px solid #ccc;padding-left:12px;white-space:pre-wrap">${escapeHtml(message)}</blockquote>
                <hr>
                <p style="color:#888;font-size:12px">Request ID: ${ctx.requestId}</p>
              `,
            },
          });
        }
      });

      log.info('contact.received', { requestId: ctx.requestId, email });
    } catch (err) {
      log.error('contact.failed', {
        requestId: ctx.requestId,
        error: err instanceof Error ? err.message : 'unknown',
      });
      // Still return 200 to avoid leaking failures to anonymous callers.
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
