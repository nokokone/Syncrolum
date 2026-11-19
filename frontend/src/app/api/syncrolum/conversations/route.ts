export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { sendSmsForOrg } from '@/lib/syncrolum/sms/dispatcher';
import { enqueueOutbox } from '@/lib/server/outbox';

const SendMessageSchema = z.object({
  contactId: z.string().min(1),
  channel: z.enum(['SMS', 'EMAIL']),
  body: z.string().trim().min(1).max(5000),
  subject: z.string().trim().max(255).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const channelFilter = url.searchParams.get('channel') || 'all';

    // 1. Fetch contacts with related activity in this organization
    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(search
          ? {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
                { company: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        submissions: {
          include: { form: { select: { name: true, slug: true } } },
          orderBy: { createdAt: 'desc' },
          take: 15,
        },
        appointments: {
          orderBy: { startAt: 'desc' },
          take: 10,
        },
        deals: {
          include: { stage: { select: { name: true, color: true } } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        tasks: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      take: 100,
    });

    if (contacts.length === 0) {
      return NextResponse.json({ conversations: [] });
    }

    // 2. Fetch all SMS logs for this org to correlate with contacts by phone
    const smsLogs = await prisma.smsMessageLog.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });

    // 3. Fetch recent EmailJobs strictly scoped to this organization (P0 / T-02)
    const emails = await prisma.emailJob.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });

    // Clean phone helper for matching
    const cleanPhone = (p?: string | null) => (p ? p.replace(/\D/g, '').slice(-9) : null);

    // Map logs to contacts
    const conversations = contacts.map((contact) => {
      const contactCleanPhone = cleanPhone(contact.phone);
      const contactEmail = contact.email?.toLowerCase();

      // Collect all events into a unified chronological stream
      const messages: Array<{
        id: string;
        channel: 'SMS' | 'EMAIL' | 'FORM' | 'APPOINTMENT';
        direction: 'INBOUND' | 'OUTBOUND';
        title?: string;
        body: string;
        status?: string;
        createdAt: string;
        meta?: Record<string, unknown>;
      }> = [];

      // A. Form Submissions (Inbound)
      for (const sub of contact.submissions) {
        const payload = sub.payload as Record<string, string> | null;
        const summary = payload
          ? Object.entries(payload)
              .map(([k, v]) => `${k}: ${v}`)
              .join('\n')
          : 'Formulaire soumis';

        messages.push({
          id: `form_${sub.id}`,
          channel: 'FORM',
          direction: 'INBOUND',
          title: `Formulaire: ${sub.form.name}`,
          body: summary,
          status: 'RECEIVED',
          createdAt: sub.createdAt.toISOString(),
          meta: { formName: sub.form.name, formSlug: sub.form.slug, payload },
        });
      }

      // B. SMS Messages (Inbound & Outbound)
      if (contactCleanPhone) {
        for (const log of smsLogs) {
          const toClean = cleanPhone(log.toNumber);
          const fromClean = cleanPhone(log.fromNumber);

          const isOutbound = toClean && toClean.endsWith(contactCleanPhone);
          const isInbound = fromClean && fromClean.endsWith(contactCleanPhone);

          if (isOutbound || isInbound) {
            messages.push({
              id: `sms_${log.id}`,
              channel: 'SMS',
              direction: isInbound || log.status === 'RECEIVED' ? 'INBOUND' : 'OUTBOUND',
              body: log.body,
              status: log.status,
              createdAt: log.createdAt.toISOString(),
              meta: {
                toNumber: log.toNumber,
                fromNumber: log.fromNumber,
                country: log.country,
              },
            });
          }
        }
      }

      // C. Emails (Outbound)
      if (contactEmail) {
        for (const em of emails) {
          if (em.to.toLowerCase() === contactEmail) {
            messages.push({
              id: `email_${em.id}`,
              channel: 'EMAIL',
              direction: 'OUTBOUND',
              title: em.subject,
              body: em.text || em.subject,
              status: em.status,
              createdAt: em.createdAt.toISOString(),
              meta: { subject: em.subject, html: em.html },
            });
          }
        }
      }

      // D. Appointments (Event)
      for (const app of contact.appointments) {
        messages.push({
          id: `apt_${app.id}`,
          channel: 'APPOINTMENT',
          direction: 'INBOUND',
          title: `Rendez-vous: ${app.title}`,
          body: `${new Date(app.startAt).toLocaleString('fr-FR')} - ${app.status}`,
          status: app.status,
          createdAt: app.startAt.toISOString(),
          meta: { startAt: app.startAt, endAt: app.endAt, meetingUrl: app.meetingUrl },
        });
      }

      // Sort chronological ascending
      messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      const lastMessage = messages[messages.length - 1] ?? null;
      const lastActivityAt = lastMessage ? lastMessage.createdAt : contact.createdAt.toISOString();

      return {
        contact: {
          id: contact.id,
          firstName: contact.firstName,
          lastName: contact.lastName,
          email: contact.email,
          phone: contact.phone,
          company: contact.company,
          jobTitle: contact.jobTitle,
          stage: contact.stage,
          tags: contact.tags,
          notes: contact.notes,
          aiPausedAt: contact.aiPausedAt ? contact.aiPausedAt.toISOString() : null,
          createdAt: contact.createdAt.toISOString(),
        },
        deals: contact.deals.map((d) => ({
          id: d.id,
          title: d.title,
          valueCents: d.valueCents,
          currency: d.currency,
          stageName: d.stage?.name ?? 'Étape',
          stageColor: d.stage?.color ?? '#06b6d4',
        })),
        tasks: contact.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
          dueAt: t.dueAt?.toISOString() ?? null,
        })),
        appointments: contact.appointments.map((a) => ({
          id: a.id,
          title: a.title,
          startAt: a.startAt.toISOString(),
          status: a.status,
        })),
        messages,
        lastMessage,
        lastActivityAt,
        messageCount: messages.length,
      };
    });

    // Filter by channel if requested
    let filtered = conversations;
    if (channelFilter !== 'all') {
      filtered = filtered.filter((c) =>
        c.messages.some((m) => m.channel.toLowerCase() === channelFilter.toLowerCase()),
      );
    }

    // Sort conversations by last activity descending (most recent first)
    filtered.sort(
      (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime(),
    );

    return NextResponse.json({ conversations: filtered });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = SendMessageSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, 'Paramètres de message invalides.');
    }

    const { contactId, channel, body, subject } = parsed.data;

    // Verify contact belongs to the organization
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId: auth.organizationId },
    });

    if (!contact) {
      return jsonError('CONTACT_NOT_FOUND', 404, 'Contact introuvable.');
    }

    if (channel === 'SMS') {
      if (!contact.phone) {
        return jsonError(
          'CONTACT_PHONE_MISSING',
          400,
          'Ce contact ne possède pas de numéro de téléphone.',
        );
      }

      const smsResult = await sendSmsForOrg({
        organizationId: auth.organizationId,
        to: contact.phone,
        body,
      });

      return NextResponse.json({
        ok: true,
        channel: 'SMS',
        status: smsResult.ok ? 'SENT' : 'FAILED',
        logId: smsResult.logId,
        reason: !smsResult.ok ? smsResult.reason : undefined,
      });
    }

    if (channel === 'EMAIL') {
      if (!contact.email) {
        return jsonError(
          'CONTACT_EMAIL_MISSING',
          400,
          'Ce contact ne possède pas d’adresse email.',
        );
      }

      const targetEmail: string = contact.email;
      const emailSubject = subject || 'Nouveau message de Syncrolum';
      const formattedHtml = `<div style="font-family:sans-serif;font-size:15px;line-height:1.5;color:#1e293b;">
        ${body.replace(/\n/g, '<br/>')}
      </div>`;

      // Create durable email job scoped to this organization (P0 / T-02)
      await prisma.emailJob.create({
        data: {
          organizationId: auth.organizationId,
          to: targetEmail,
          subject: emailSubject,
          html: formattedHtml,
          text: body,
          status: 'PENDING',
        },
      });

      // Enqueue to outbox for immediate dispatch
      try {
        await prisma.$transaction(async (tx) => {
          await enqueueOutbox(tx, {
            kind: 'email.contact_lead',
            payload: {
              to: targetEmail,
              subject: emailSubject,
              html: formattedHtml,
            },
          });
        });
      } catch {
        /* Non-fatal: EmailJob row will still be drained by cron */
      }

      return NextResponse.json({
        ok: true,
        channel: 'EMAIL',
        status: 'PENDING',
      });
    }

    return jsonError('UNSUPPORTED_CHANNEL', 400);
  });
}
