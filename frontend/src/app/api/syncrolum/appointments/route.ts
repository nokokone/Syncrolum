// GET  /api/syncrolum/appointments — list upcoming + past (chronological)
// POST /api/syncrolum/appointments — create
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  contactId: z.string().optional().nullable(),
  location: z.string().max(300).optional().nullable(),
  meetingUrl: z.string().url().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.appointment.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { startAt: 'asc' },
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
    if (new Date(d.endAt) <= new Date(d.startAt)) return jsonError('INVALID_RANGE', 400);
    if (d.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: d.contactId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!contact) return jsonError('INVALID_CONTACT', 400);
    }
    const appt = await prisma.appointment.create({
      data: {
        organizationId: auth.organizationId,
        title: d.title,
        description: d.description ?? null,
        startAt: new Date(d.startAt),
        endAt: new Date(d.endAt),
        contactId: d.contactId ?? null,
        location: d.location ?? null,
        meetingUrl: d.meetingUrl ?? null,
        assignedToUserId: auth.userId,
      },
    });
    return NextResponse.json({ ok: true, appointment: appt }, { status: 201 });
  });
}
