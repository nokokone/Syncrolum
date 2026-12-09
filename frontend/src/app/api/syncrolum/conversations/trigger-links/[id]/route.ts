export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../_helpers';
import type { Prisma } from '@prisma/client';
import { assertSafePublicUrl } from '@/lib/syncrolum/ai/parsers/web-parser';

const UpdateTriggerLinkSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  destinationUrl: z.string().trim().url().optional(),
  isActive: z.boolean().optional(),
  description: z.string().trim().max(500).optional().nullable(),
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

    const link = await prisma.triggerLink.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        _count: {
          select: { clicks: true },
        },
      },
    });

    if (!link) {
      return jsonError('NOT_FOUND', 404, 'Trigger Link introuvable');
    }

    return NextResponse.json({ link });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateTriggerLinkSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const existing = await prisma.triggerLink.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Trigger Link introuvable');
    }

    if (parsed.data.destinationUrl) {
      try {
        assertSafePublicUrl(parsed.data.destinationUrl);
      } catch (err: unknown) {
        return jsonError(
          'UNSAFE_URL',
          400,
          (err instanceof Error ? err.message : undefined) || 'URL non autorisée',
        );
      }
    }

    const updateData = pickDefined(parsed.data) as Prisma.TriggerLinkUpdateInput;

    const updated = await prisma.triggerLink.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ link: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.triggerLink.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Trigger Link introuvable');
    }

    await prisma.triggerLink.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, deleted: true });
  });
}
