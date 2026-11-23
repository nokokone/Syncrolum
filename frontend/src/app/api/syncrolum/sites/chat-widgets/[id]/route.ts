// GET    /api/syncrolum/sites/chat-widgets/[id] — get widget
// PATCH  /api/syncrolum/sites/chat-widgets/[id] — update widget
// DELETE /api/syncrolum/sites/chat-widgets/[id] — delete widget
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  widgetType: z.enum(['ALL_IN_ONE', 'SMS_EMAIL']).optional(),
  isActive: z.boolean().optional(),
  styleJson: z.unknown().optional(),
  windowJson: z.unknown().optional(),
  messagingJson: z.unknown().optional(),
  channelsJson: z.unknown().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const widget = await prisma.chatWidgetConfig.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!widget) return jsonError('NOT_FOUND', 404);

    return NextResponse.json({ widget });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const existing = await prisma.chatWidgetConfig.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const data: Prisma.ChatWidgetConfigUpdateInput = pickDefined({
      name: parsed.data.name,
      widgetType: parsed.data.widgetType,
      isActive: parsed.data.isActive,
      styleJson: parsed.data.styleJson as Prisma.InputJsonValue | undefined,
      windowJson: parsed.data.windowJson as Prisma.InputJsonValue | undefined,
      messagingJson: parsed.data.messagingJson as Prisma.InputJsonValue | undefined,
      channelsJson: parsed.data.channelsJson as Prisma.InputJsonValue | undefined,
    });

    const updated = await prisma.chatWidgetConfig.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, widget: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const existing = await prisma.chatWidgetConfig.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.chatWidgetConfig.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
