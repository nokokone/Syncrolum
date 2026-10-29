// GET  /api/syncrolum/campaigns  — list
// POST /api/syncrolum/campaigns  — create (draft only — sending is a later feature)
export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(200),
  channel: z.enum(['EMAIL', 'SMS', 'WHATSAPP']).optional(),
  subject: z.string().max(200).optional().nullable(),
  content: z.string().max(20000).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.campaign.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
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
    const campaign = await prisma.campaign.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        channel: d.channel ?? 'EMAIL',
        status: 'DRAFT',
        subject: d.subject ?? null,
        content: d.content ?? null,
      },
    });
    return NextResponse.json({ ok: true, campaign }, { status: 201 });
  });
}
