// GET  /api/syncrolum/sub-accounts - list sub-accounts of the current
//      PRIMARY org (the "agency root" the caller controls). Empty list if
//      the caller doesn't own a PRIMARY org.
// POST /api/syncrolum/sub-accounts - create a new SUB_ACCOUNT child under
//      the caller's PRIMARY org. The agency owner becomes the sub-account's
//      owner too, and gets an OWNER membership row inserted in one tx.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { planLimitErrorResponse } from '@/lib/server/middleware/require-capability';
import { withParentSubAccountSlot } from '@/lib/server/plans/resolve-plan';
import { importSnapshotIntoOrganization, type SnapshotContent } from '@/lib/syncrolum/snapshots';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  // Optional snapshot to apply right after creating the sub-account. The
  // caller must have access to the snapshot (checked below). Deploy failures
  // DON'T roll back the sub-account itself - it stays usable and the user
  // can re-deploy from the Agency page.
  snapshotId: z.string().min(1).max(60).optional(),
});

// Agency root = the first PRIMARY org the user owns.
async function resolveAgencyRoot(userId: string) {
  return prisma.organization.findFirst({
    where: { ownerId: userId, kind: 'PRIMARY' },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true },
  });
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;
    const userId = auth.user.sub;

    const agency = await resolveAgencyRoot(userId);
    if (!agency) return NextResponse.json({ agency: null, items: [] });

    const items = await prisma.organization.findMany({
      where: { parentOrganizationId: agency.id, kind: 'SUB_ACCOUNT' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        name: true,
        plan: true,
        billingStatus: true,
        createdAt: true,
        _count: {
          select: {
            contacts: true,
            deals: true,
            forms: true,
            sites: true,
          },
        },
      },
    });
    return NextResponse.json({
      agency: { id: agency.id, name: agency.name },
      items,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;
    const userId = auth.user.sub;
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    const agency = await resolveAgencyRoot(userId);
    if (!agency) {
      return NextResponse.json({ error: 'NO_AGENCY_ROOT' }, { status: 400 });
    }

    const base = parsed.data.slug ?? slugify(parsed.data.name) ?? '';
    let slug = base || 'sub';
    for (let i = 0; i < 30; i++) {
      const existing = await prisma.organization.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${base || 'sub'}-${i + 2}`;
    }

    // Quota de sous-comptes dérivé de la matrice (Starter : 3, Growth et
    // Scale : illimité), vérifié dans la même transaction que la création,
    // sous verrou par agence. 403 PLAN_REQUIRED quand le plafond est atteint.
    let sub;
    try {
      sub = await withParentSubAccountSlot(agency.id, async (tx) => {
        const created = await tx.organization.create({
          data: {
            slug,
            name: parsed.data.name,
            ownerId: userId,
            kind: 'SUB_ACCOUNT',
            parentOrganizationId: agency.id,
            plan: 'STARTER',
            billingStatus: 'ACTIVE',
          },
        });
        // The agency owner gets an explicit OWNER membership in the
        // sub-account too, mirroring the onboarding flow.
        await tx.organizationMember.create({
          data: {
            organizationId: created.id,
            userId,
            role: 'OWNER',
          },
        });
        return created;
      });
    } catch (err) {
      const denied = planLimitErrorResponse(err);
      if (denied) return denied;
      throw err;
    }

    log.info('sub-account created', {
      agencyId: agency.id,
      subAccountId: sub.id,
      ownerId: userId,
    });

    // Optional: deploy a snapshot right away. Fail-soft: if the snapshot
    // doesn't belong to the caller or can't be imported, the sub-account
    // stays live and we report the issue so the UI can show it.
    let deployWarning: string | null = null;
    let deployed = false;
    if (parsed.data.snapshotId) {
      const snapshot = await prisma.snapshot.findFirst({
        where: { id: parsed.data.snapshotId, organizationId: agency.id },
        select: { contentJson: true },
      });
      if (!snapshot) {
        deployWarning = 'SNAPSHOT_NOT_FOUND';
      } else {
        try {
          await importSnapshotIntoOrganization(
            sub.id,
            snapshot.contentJson as unknown as SnapshotContent,
          );
          deployed = true;
        } catch (e) {
          const msg = e instanceof Error ? e.message : 'unknown';
          deployWarning = msg.startsWith('UNSUPPORTED_SNAPSHOT_VERSION')
            ? 'UNSUPPORTED_SNAPSHOT_VERSION'
            : 'DEPLOY_FAILED';
          log.warn('sub-account snapshot deploy failed', {
            subAccountId: sub.id,
            err: msg,
          });
        }
      }
    }

    return NextResponse.json(
      { ok: true, subAccount: sub, deployed, deployWarning },
      { status: 201 },
    );
  });
}
