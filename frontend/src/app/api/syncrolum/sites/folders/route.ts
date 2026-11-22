// GET  /api/syncrolum/sites/folders — list site folders
// POST /api/syncrolum/sites/folders — create a folder
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(100),
  kind: z.enum(['FUNNEL', 'WEBSITE', 'STORE', 'TUNNEL']).default('FUNNEL'),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const kind = searchParams.get('kind');

    const folders = await prisma.siteFolder.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(kind
          ? kind === 'TUNNEL' || kind === 'FUNNEL'
            ? { kind: { in: ['TUNNEL', 'FUNNEL'] } }
            : { kind }
          : {}),
      },
      include: {
        _count: { select: { projects: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items: folders, folders });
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

    const folder = await prisma.siteFolder.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        kind: parsed.data.kind,
      },
    });

    return NextResponse.json({ ok: true, folder }, { status: 201 });
  });
}
