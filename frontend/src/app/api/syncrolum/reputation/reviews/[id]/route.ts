export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const PatchReviewSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'HIDDEN']).optional(),
  responseBody: z.string().trim().max(3000).optional().nullable(),
  authorName: z.string().trim().min(1).max(120).optional(),
  authorRole: z.string().trim().max(120).optional().nullable(),
  rating: z.number().int().min(1).max(5).optional(),
  body: z.string().trim().min(5).max(3000).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.testimonial.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    const json = await req.json().catch(() => null);
    const parsed = PatchReviewSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.authorName !== undefined) data.authorName = parsed.data.authorName;
    if (parsed.data.authorRole !== undefined) data.authorRole = parsed.data.authorRole;
    if (parsed.data.rating !== undefined) data.rating = parsed.data.rating;
    if (parsed.data.body !== undefined) data.body = parsed.data.body;

    if (parsed.data.responseBody !== undefined) {
      data.responseBody = parsed.data.responseBody;
      data.respondedAt = parsed.data.responseBody ? new Date() : null;
    }

    const updated = await prisma.testimonial.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, testimonial: updated });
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
    const existing = await prisma.testimonial.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.testimonial.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, deletedId: id });
  });
}
