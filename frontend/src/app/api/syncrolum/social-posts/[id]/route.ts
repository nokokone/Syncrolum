// PATCH  /api/syncrolum/social-posts/[id] - edit caption / schedule / status
// DELETE /api/syncrolum/social-posts/[id]
//
// Status transitions supported (MVP, no external push):
//   DRAFT      → SCHEDULED (need scheduledAt) | PUBLISHED (stamp publishedAt)
//   SCHEDULED  → DRAFT | PUBLISHED | FAILED
//   PUBLISHED  → stays (no un-publish; create a new post if needed)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const PatchBody = z.object({
  caption: z.string().trim().min(1).max(5000).optional(),
  mediaUrls: z.array(z.string().url().max(2000)).max(10).optional(),
  linkUrl: z.string().url().max(2000).nullable().optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'FAILED']).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const row = await prisma.socialPost.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, status: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    if (row.status === 'PUBLISHED' && parsed.data.status && parsed.data.status !== 'PUBLISHED') {
      return jsonError('ALREADY_PUBLISHED', 409);
    }
    const data: Prisma.SocialPostUpdateInput = {};
    if (parsed.data.caption !== undefined) data.caption = parsed.data.caption;
    if (parsed.data.mediaUrls !== undefined) data.mediaUrls = parsed.data.mediaUrls;
    if (parsed.data.linkUrl !== undefined) data.linkUrl = parsed.data.linkUrl;
    if (parsed.data.scheduledAt !== undefined) {
      data.scheduledAt = parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null;
    }
    if (parsed.data.status !== undefined) {
      data.status = parsed.data.status;
      if (parsed.data.status === 'PUBLISHED') data.publishedAt = new Date();
    }
    const updated = await prisma.socialPost.update({ where: { id }, data });
    return NextResponse.json({ ok: true, post: updated });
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
    const row = await prisma.socialPost.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.socialPost.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
