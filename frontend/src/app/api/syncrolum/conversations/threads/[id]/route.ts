export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../_helpers';
import type { Prisma } from '@prisma/client';

const UpdateThreadSchema = z.object({
  isStarred: z.boolean().optional(),
  status: z.enum(['OPEN', 'CLOSED', 'ARCHIVED']).optional(),
  unreadCount: z.number().int().min(0).optional(),
  assignedToId: z.string().nullable().optional(),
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

    const thread = await prisma.conversationThread.findFirst({
      where: {
        id,
        organizationId: auth.organizationId,
      },
      include: {
        contact: {
          include: {
            deals: {
              include: { stage: { select: { name: true, color: true } } },
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
            appointments: {
              orderBy: { startAt: 'desc' },
              take: 5,
            },
            tasks: {
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
            companyRel: true,
            automationEnrollments: {
              take: 5,
              orderBy: { enrolledAt: 'desc' },
            },
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    if (!thread) {
      return jsonError('NOT_FOUND', 404, 'Fil de discussion introuvable');
    }

    return NextResponse.json({ thread });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateThreadSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const existing = await prisma.conversationThread.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Fil de discussion introuvable');
    }

    const updateData = pickDefined(parsed.data) as Prisma.ConversationThreadUpdateInput;

    const updated = await prisma.conversationThread.update({
      where: { id },
      data: updateData,
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            company: true,
            stage: true,
            tags: true,
            dndSettingsJson: true,
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ thread: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.conversationThread.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Fil de discussion introuvable');
    }

    // Mark as ARCHIVED or delete
    const url = new URL(req.url);
    const hardDelete = url.searchParams.get('hard') === 'true';

    if (hardDelete) {
      await prisma.conversationThread.delete({
        where: { id },
      });
      return NextResponse.json({ success: true, deleted: true });
    } else {
      const archived = await prisma.conversationThread.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });
      return NextResponse.json({ success: true, thread: archived });
    }
  });
}
