export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { sendSmsForOrg } from '@/lib/syncrolum/sms/dispatcher';
import { enqueueOutbox } from '@/lib/server/outbox';
import { enforceOrgRateLimit } from '@/lib/server/middleware/rate-limit-by-orgid';

const CreateMessageSchema = z.object({
  channel: z.enum(['SMS', 'WHATSAPP', 'EMAIL', 'INTERNAL']),
  direction: z.enum(['INBOUND', 'OUTBOUND', 'INTERNAL']).default('OUTBOUND'),
  body: z.string().trim().min(1, 'Le message ne peut pas être vide').max(10000),
  subject: z.string().trim().max(255).optional().nullable(),
  fromAddress: z.string().trim().optional().nullable(),
  toAddress: z.string().trim().optional().nullable(),
  cc: z.string().trim().optional().nullable(),
  bcc: z.string().trim().optional().nullable(),
  attachmentsJson: z.any().optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

function interpolateVariables(
  text: string,
  contact: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    company?: string | null;
  },
  user: { name?: string | null; email?: string | null },
  triggerLinks: Array<{ slug: string; id: string }>,
  appUrl: string,
): string {
  let result = text;
  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Client';
  const firstName = contact.firstName || 'Client';
  const lastName = contact.lastName || '';
  const email = contact.email || '';
  const phone = contact.phone || '';
  const company = contact.company || '';
  const userName = user.name || "L'équipe";

  result = result
    .replace(/\{\{contact\.name\}\}/gi, fullName)
    .replace(/\{\{contact\.first_name\}\}/gi, firstName)
    .replace(/\{\{contact\.firstName\}\}/gi, firstName)
    .replace(/\{\{contact\.last_name\}\}/gi, lastName)
    .replace(/\{\{contact\.lastName\}\}/gi, lastName)
    .replace(/\{\{contact\.email\}\}/gi, email)
    .replace(/\{\{contact\.phone\}\}/gi, phone)
    .replace(/\{\{contact\.company\}\}/gi, company)
    .replace(/\{\{user\.name\}\}/gi, userName)
    .replace(/\{\{userName\}\}/gi, userName)
    .replace(/\{\{contactName\}\}/gi, fullName);

  // Replace trigger links: {{trigger_link.<slug>}}
  for (const link of triggerLinks) {
    const linkRegex = new RegExp(`\\{\\{trigger_link\\.${link.slug}\\}\\}`, 'gi');
    const publicUrl = `${appUrl}/l/${link.slug}?c=${contact.id}`;
    result = result.replace(linkRegex, publicUrl);
  }

  return result;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const thread = await prisma.conversationThread.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!thread) {
      return jsonError('NOT_FOUND', 404, 'Fil de discussion introuvable');
    }

    const messages = await prisma.conversationMessage.findMany({
      where: {
        threadId: id,
        organizationId: auth.organizationId,
      },
      orderBy: { createdAt: 'asc' },
      include: {
        sentBy: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ messages });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const thread = await prisma.conversationThread.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { contact: true },
    });
    if (!thread) {
      return jsonError('NOT_FOUND', 404, 'Fil de discussion introuvable');
    }

    const body = await req.json().catch(() => null);
    const parsed = CreateMessageSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const data = parsed.data;

    // V5 §F-S6 — per-org rate-limit on cost-externalized channels.
    // SMS + WhatsApp share the 'sms' bucket (both metered by WaSender /
    // mobile operators); EMAIL lives in its own bucket; INTERNAL messages
    // stay unbilled → no limit.
    if (data.channel === 'SMS' || data.channel === 'WHATSAPP') {
      const limited = await enforceOrgRateLimit(auth.organizationId, 'sms');
      if (limited) return limited;
    } else if (data.channel === 'EMAIL') {
      const limited = await enforceOrgRateLimit(auth.organizationId, 'email');
      if (limited) return limited;
    }

    // Fetch user details for variable interpolation
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true, email: true },
    });

    // Fetch trigger links for interpolation
    const triggerLinks = await prisma.triggerLink.findMany({
      where: { organizationId: auth.organizationId, isActive: true },
      select: { slug: true, id: true },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin || 'https://syncrolum.com';

    // Interpolate body and subject
    const interpolatedBody = interpolateVariables(
      data.body,
      thread.contact,
      user || {},
      triggerLinks,
      appUrl,
    );

    const interpolatedSubject = data.subject
      ? interpolateVariables(data.subject, thread.contact, user || {}, triggerLinks, appUrl)
      : null;

    let messageStatus = 'SENT';
    if (data.scheduledAt) {
      messageStatus = 'SCHEDULED';
    } else if (data.direction === 'INBOUND') {
      messageStatus = 'RECEIVED';
    }

    // Channel specific dispatch if outbound and not scheduled
    if (data.direction === 'OUTBOUND' && !data.scheduledAt) {
      if (data.channel === 'SMS' && thread.contact.phone) {
        try {
          await sendSmsForOrg({
            organizationId: auth.organizationId,
            to: thread.contact.phone,
            body: interpolatedBody,
          });
        } catch {
          messageStatus = 'FAILED';
        }
      } else if (data.channel === 'EMAIL' && thread.contact.email) {
        try {
          const targetTo = data.toAddress || thread.contact.email;
          const emailSubj = interpolatedSubject || 'Message de Syncrolum';
          const emailHtml = `<p>${interpolatedBody.replace(/\n/g, '<br/>')}</p>`;

          await prisma.emailJob.create({
            data: {
              organizationId: auth.organizationId,
              to: targetTo,
              subject: emailSubj,
              html: emailHtml,
              text: interpolatedBody,
              status: 'PENDING',
            },
          });

          await prisma.$transaction(async (tx) => {
            await enqueueOutbox(tx, {
              kind: 'email.contact_lead',
              payload: {
                to: targetTo,
                subject: emailSubj,
                html: emailHtml,
              },
            });
          });
        } catch {
          // Fallback enqueue
        }
      }
    }

    const fromAddr: string | null =
      data.fromAddress ??
      (data.direction === 'OUTBOUND' ? (user?.email ?? null) : (thread.contact.email ?? null));
    const toAddr: string | null =
      data.toAddress ?? (data.direction === 'OUTBOUND' ? (thread.contact.email ?? null) : null);
    const sentByUserId: string | null = data.direction !== 'INBOUND' ? auth.userId : null;
    const schedAt: Date | null = data.scheduledAt ? new Date(data.scheduledAt) : null;
    const attJson: Prisma.InputJsonValue = (
      data.attachmentsJson ? JSON.parse(JSON.stringify(data.attachmentsJson)) : []
    ) as Prisma.InputJsonValue;

    const message = await prisma.conversationMessage.create({
      data: {
        organizationId: auth.organizationId,
        threadId: id,
        contactId: thread.contactId,
        channel: data.channel,
        direction: data.direction,
        fromAddress: fromAddr,
        toAddress: toAddr,
        cc: data.cc ?? null,
        bcc: data.bcc ?? null,
        subject: interpolatedSubject ?? null,
        body: interpolatedBody,
        attachmentsJson: attJson,
        status: messageStatus,
        scheduledAt: schedAt,
        sentById: sentByUserId,
      },
      include: {
        sentBy: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    // Update conversation thread metadata
    const updateData: Record<string, unknown> = {
      lastMessageAt: new Date(),
      lastMessagePreview: interpolatedBody.slice(0, 150),
      lastChannel: data.channel,
      status: 'OPEN',
    };

    if (data.direction === 'INBOUND') {
      updateData.unreadCount = { increment: 1 };
    }

    const updatedThread = await prisma.conversationThread.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(
      {
        message,
        thread: updatedThread,
      },
      { status: 201 },
    );
  });
}
