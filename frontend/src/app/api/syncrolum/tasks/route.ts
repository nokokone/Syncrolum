// GET  /api/syncrolum/tasks  — list open tasks
// POST /api/syncrolum/tasks  — create task
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  dueAt: z.string().datetime().optional().nullable(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
  contactId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.task.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      take: 200,
      include: {
        contact: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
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
    const d = parsed.data;

    if (d.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: d.contactId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!contact) return jsonError('INVALID_CONTACT', 400);
    }

    const task = await prisma.task.create({
      data: {
        organizationId: auth.organizationId,
        title: d.title,
        description: d.description ?? null,
        dueAt: d.dueAt ? new Date(d.dueAt) : null,
        priority: d.priority ?? 'NORMAL',
        contactId: d.contactId ?? null,
        assignedToUserId: auth.userId,
      },
    });
    return NextResponse.json({ ok: true, task }, { status: 201 });
  });
}
