// PATCH /api/syncrolum/organization — update the caller's current organization.
// Only OWNER can edit (OWNER > ADMIN > MEMBER). Non-owners get 403.
// Slug changes are not supported — the public URL stability outweighs the
// rename convenience, and sites/forms already depend on the slug.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120),
});

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;
    const userId = auth.user.sub;

    // Only OWNER can rename. The ownership check uses Organization.ownerId
    // directly (the canonical OWNER signal) rather than reading the
    // membership row — ownerId cannot be edited through this endpoint and
    // is set in the create-org transaction.
    const org = await prisma.organization.findFirst({
      where: { id: resolved.organizationId },
      select: { id: true, ownerId: true },
    });
    if (!org) return jsonError('NOT_FOUND', 404);
    if (org.ownerId !== userId) return jsonError('FORBIDDEN', 403);

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const updated = await prisma.organization.update({
      where: { id: org.id },
      data: { name: parsed.data.name },
      select: { id: true, slug: true, name: true, plan: true, billingStatus: true },
    });
    return NextResponse.json({ ok: true, organization: updated });
  });
}
