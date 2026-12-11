// GET  /api/syncrolum/sites/chat-widgets — list chat widgets
// POST /api/syncrolum/sites/chat-widgets — create chat widget
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  widgetType: z.enum(['ALL_IN_ONE', 'SMS_EMAIL']).default('ALL_IN_ONE'),
  styleJson: z.unknown().optional(),
  windowJson: z.unknown().optional(),
  messagingJson: z.unknown().optional(),
  channelsJson: z.unknown().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.chatWidgetConfig.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const defaultStyle = {
      primaryColor: '#0d9488',
      position: 'bottom-right',
      avatarUrl: '',
      headerText: 'Discutez avec nous',
      subHeaderText: 'Réponse habituelle en quelques minutes',
    };

    const defaultWindow = {
      greetingMessage: 'Bonjour ! Comment pouvons-nous vous aider aujourd’hui ?',
      requireEmail: true,
      requirePhone: true,
      showConsentCheckbox: true,
      consentText: 'J’accepte de recevoir des communications par SMS ou WhatsApp.',
    };

    const defaultMessaging = {
      channels: ['WHATSAPP', 'LIVE_CHAT', 'EMAIL_SMS'],
      whatsappNumber: '',
      acknowledgmentMessage:
        'Merci ! Votre message a bien été reçu, nous revenons vers vous rapidement.',
    };

    const widget = await prisma.chatWidgetConfig.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        widgetType: parsed.data.widgetType,
        styleJson: (parsed.data.styleJson ?? defaultStyle) as Prisma.InputJsonValue,
        windowJson: (parsed.data.windowJson ?? defaultWindow) as Prisma.InputJsonValue,
        messagingJson: (parsed.data.messagingJson ?? defaultMessaging) as Prisma.InputJsonValue,
        channelsJson: (parsed.data.channelsJson ?? [
          'WHATSAPP',
          'LIVE_CHAT',
          'EMAIL_SMS',
        ]) as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ ok: true, widget }, { status: 201 });
  });
}
