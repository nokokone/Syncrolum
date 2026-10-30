// POST /api/syncrolum/snapshots/[id]/deploy
//
// Deploys an existing snapshot's contentJson into another organization the
// caller controls (a sub-account typically). Requires the target org to be
// a sub-account of the caller's agency root OR an org the caller owns.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { userHasOrgAccess } from '../../../_helpers';
import { importSnapshotIntoOrganization, type SnapshotContent } from '@/lib/syncrolum/snapshots';

const Body = z.object({
  targetOrganizationId: z.string().min(1).max(60),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;
    const userId = auth.user.sub;
    const { id } = await params;
    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }

    // Caller must have access to BOTH the source snapshot (via its owning
    // org) and the target org.
    const snapshot = await prisma.snapshot.findUnique({
      where: { id },
      select: { organizationId: true, contentJson: true, name: true },
    });
    if (!snapshot) {
      return NextResponse.json({ error: 'SNAPSHOT_NOT_FOUND' }, { status: 404 });
    }
    const [canReadSource, canWriteTarget] = await Promise.all([
      userHasOrgAccess(userId, snapshot.organizationId),
      userHasOrgAccess(userId, parsed.data.targetOrganizationId),
    ]);
    if (!canReadSource || !canWriteTarget) {
      return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
    }

    try {
      const counts = await importSnapshotIntoOrganization(
        parsed.data.targetOrganizationId,
        snapshot.contentJson as unknown as SnapshotContent,
      );
      log.info('snapshot deployed', {
        snapshotId: id,
        targetOrgId: parsed.data.targetOrganizationId,
        ...counts,
      });
      return NextResponse.json({ ok: true, counts });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'unknown';
      if (msg.startsWith('UNSUPPORTED_SNAPSHOT_VERSION')) {
        return NextResponse.json({ error: 'UNSUPPORTED_SNAPSHOT_VERSION' }, { status: 400 });
      }
      log.warn('snapshot deploy failed', { err: msg });
      return NextResponse.json({ error: 'DEPLOY_FAILED' }, { status: 500 });
    }
  });
}
