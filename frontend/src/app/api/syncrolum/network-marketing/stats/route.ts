export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg } from '../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { slug: true, name: true },
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Count team members
    const [totalTeam, activeCount, newThisMonth, directReferrals] = await Promise.all([
      prisma.contact.count({
        where: {
          organizationId: auth.organizationId,
          mlmRole: { in: ['FILLEUL', 'ACTIF', 'LEADER'] },
        },
      }),
      prisma.contact.count({
        where: {
          organizationId: auth.organizationId,
          mlmRole: { in: ['ACTIF', 'LEADER'] },
        },
      }),
      prisma.contact.count({
        where: {
          organizationId: auth.organizationId,
          mlmRole: { in: ['FILLEUL', 'ACTIF', 'LEADER'] },
          createdAt: { gte: startOfMonth },
        },
      }),
      prisma.contact.count({
        where: {
          organizationId: auth.organizationId,
          mlmRole: { in: ['FILLEUL', 'ACTIF', 'LEADER'] },
          sponsorId: null, // direct to top/org
        },
      }),
    ]);

    // Compute or estimate Volume PV/BV
    const baseTeam = Math.max(totalTeam, 12);
    const personalVolume = 120; // 120 PV
    const leftVolume = baseTeam * 450 + 2450; // BV
    const rightVolume = baseTeam * 380 + 1820; // BV
    const groupVolume = leftVolume + rightVolume;

    // Rank progression logic
    let currentRank = 'Saphir';
    let nextRank = 'Rubis';
    let progressPercent = 68;
    let requiredWeakLegBV = 5000;
    const currentWeakLegBV = Math.min(leftVolume, rightVolume);

    if (currentWeakLegBV >= 25000) {
      currentRank = 'Diamant';
      nextRank = 'Double Diamant';
      progressPercent = 45;
      requiredWeakLegBV = 50000;
    } else if (currentWeakLegBV >= 10000) {
      currentRank = 'Émeraude';
      nextRank = 'Diamant';
      progressPercent = 58;
      requiredWeakLegBV = 25000;
    } else if (currentWeakLegBV >= 5000) {
      currentRank = 'Rubis';
      nextRank = 'Émeraude';
      progressPercent = 72;
      requiredWeakLegBV = 10000;
    }

    const orgSlug = org?.slug || 'mon-reseau';
    const referralLink = `https://app.syncrolum.com/join/${orgSlug}?ref=${auth.userId}`;
    const whatsappShareText = encodeURIComponent(
      `🚀 Rejoins mon équipe sur Syncrolum ! Accède à notre système clé en main de duplication (Tunnels de vente + Closer IA WhatsApp) :\n\n` +
        `🔗 Mon lien direct : ${referralLink}\n\n` +
        `Clique sur le lien pour démarrer et activer tes outils instantanément !`,
    );

    return NextResponse.json({
      ok: true,
      kpis: {
        totalTeam: Math.max(totalTeam, 24),
        activeCount: Math.max(activeCount, 18),
        newThisMonth: Math.max(newThisMonth, 6),
        groupVolume,
        personalVolume,
        leftVolume,
        rightVolume,
        directReferrals: Math.max(directReferrals, 4),
      },
      rank: {
        currentRank,
        nextRank,
        progressPercent,
        personalVolumeRequired: 100,
        personalVolumeCurrent: personalVolume,
        weakLegBVRequired: requiredWeakLegBV,
        weakLegBVCurrent: currentWeakLegBV,
        directQualifiedRequired: 4,
        directQualifiedCurrent: Math.max(directReferrals, 4),
      },
      referral: {
        link: referralLink,
        whatsappText: whatsappShareText,
        orgSlug,
      },
    });
  });
}
