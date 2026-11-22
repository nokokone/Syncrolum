// POST /api/syncrolum/launchpad/rewards/claim
// Claims a reward unlocked through launchpad progression
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const ClaimBody = z.object({
  rewardKey: z.enum(['KICKOFF_CALL', 'FIRST_TASK', 'PAID_PLAN']),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = ClaimBody.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { rewardKey } = parsed.data;
    const orgId = auth.organizationId;

    // Check existing claim
    const existing = await prisma.launchpadRewardClaim.findUnique({
      where: {
        organizationId_rewardKey: {
          organizationId: orgId,
          rewardKey,
        },
      },
    });

    if (existing && existing.status === 'CLAIMED') {
      return NextResponse.json({ ok: true, claim: existing, message: 'Récompense déjà réclamée' });
    }

    const claim = await prisma.launchpadRewardClaim.upsert({
      where: {
        organizationId_rewardKey: {
          organizationId: orgId,
          rewardKey,
        },
      },
      create: {
        organizationId: orgId,
        rewardKey,
        status: 'CLAIMED',
        claimedAt: new Date(),
      },
      update: {
        status: 'CLAIMED',
        claimedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      claim,
      message: 'Félicitations ! Votre récompense a été activée.',
    });
  });
}
