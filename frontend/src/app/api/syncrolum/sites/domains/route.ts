// GET  /api/syncrolum/sites/domains — list custom domains
// POST /api/syncrolum/sites/domains — connect custom domain
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  hostname: z.string().trim().min(3).max(120),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const domains = await prisma.siteDomain.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { projects: true } },
      },
    });

    return NextResponse.json({ items: domains, domains });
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

    const cleanHostname = parsed.data.hostname
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');

    const existing = await prisma.siteDomain.findUnique({
      where: { hostname: cleanHostname },
    });
    if (existing) return jsonError('DOMAIN_ALREADY_EXISTS', 409);

    const domain = await prisma.siteDomain.create({
      data: {
        organizationId: auth.organizationId,
        hostname: cleanHostname,
        status: 'PENDING_DNS',
        sslEnabled: true,
      },
    });

    return NextResponse.json({ ok: true, domain }, { status: 201 });
  });
}
