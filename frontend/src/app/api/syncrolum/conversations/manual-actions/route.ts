export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateManualActionSchema = z.object({
  contactId: z.string().min(1, 'contactId is required'),
  type: z.enum(['CALL', 'SMS', 'WHATSAPP', 'EMAIL']),
  title: z.string().trim().min(1, 'Le titre est obligatoire'),
  notes: z.string().trim().optional().nullable(),
  dueAt: z.string().datetime().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  workflowId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const status = url.searchParams.get('status') || 'PENDING';
    const type = url.searchParams.get('type') || '';
    const assignedToId = url.searchParams.get('assignedToId') || '';

    const where: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (type && ['CALL', 'SMS', 'WHATSAPP', 'EMAIL'].includes(type.toUpperCase())) {
      where.type = type.toUpperCase();
    }

    if (assignedToId) {
      where.assignedToId = assignedToId;
    }

    const items = await prisma.manualActionItem.findMany({
      where,
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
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
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    });

    const [pendingCount, completedCount, skippedCount] = await Promise.all([
      prisma.manualActionItem.count({
        where: { organizationId: auth.organizationId, status: 'PENDING' },
      }),
      prisma.manualActionItem.count({
        where: { organizationId: auth.organizationId, status: 'COMPLETED' },
      }),
      prisma.manualActionItem.count({
        where: { organizationId: auth.organizationId, status: 'SKIPPED' },
      }),
    ]);

    return NextResponse.json({
      items,
      counts: {
        pending: pendingCount,
        completed: completedCount,
        skipped: skippedCount,
        total: pendingCount + completedCount + skippedCount,
      },
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateManualActionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const data = parsed.data;

    const contact = await prisma.contact.findFirst({
      where: { id: data.contactId, organizationId: auth.organizationId },
    });
    if (!contact) {
      return jsonError('CONTACT_NOT_FOUND', 404, 'Contact introuvable');
    }

    const item = await prisma.manualActionItem.create({
      data: {
        organizationId: auth.organizationId,
        contactId: data.contactId,
        workflowId: data.workflowId || null,
        type: data.type,
        title: data.title,
        notes: data.notes || null,
        dueAt: data.dueAt ? new Date(data.dueAt) : null,
        assignedToId: data.assignedToId || auth.userId,
        status: 'PENDING',
      },
      include: {
        contact: true,
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  });
}
