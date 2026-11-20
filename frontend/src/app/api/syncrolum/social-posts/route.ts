// GET  /api/syncrolum/social-posts - list for current org (optional status filter)
// POST /api/syncrolum/social-posts - create (DRAFT or SCHEDULED)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const PLATFORMS = ['facebook', 'instagram', 'twitter', 'linkedin', 'tiktok', 'gmb'] as const;

const CreateBody = z.object({
  platform: z.enum(PLATFORMS),
  caption: z.string().trim().min(1).max(5000),
  mediaUrls: z.array(z.string().url().max(2000)).max(10).optional(),
  linkUrl: z.string().url().max(2000).optional(),
  scheduledAt: z.string().datetime().optional(),
  status: z.enum(['DRAFT', 'SCHEDULED']).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const items = await prisma.socialPost.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(status ? { status } : {}),
      },
      orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    });
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;
    // If scheduledAt provided + no explicit status -> SCHEDULED.
    const status = d.status ?? (d.scheduledAt ? 'SCHEDULED' : 'DRAFT');
    const post = await prisma.socialPost.create({
      data: {
        organizationId: auth.organizationId,
        platform: d.platform,
        caption: d.caption,
        mediaUrls: d.mediaUrls ?? [],
        linkUrl: d.linkUrl ?? null,
        status,
        scheduledAt: d.scheduledAt ? new Date(d.scheduledAt) : null,
      },
    });
    return NextResponse.json({ ok: true, post }, { status: 201 });
  });
}
