import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';

/**
 * Paliers de Warm-up IP/Domaine (Stages 1 à 15)
 * Conformes aux standards de délivrabilité Postmark / SendGrid / Google Workspace 2026.
 */
export const WARMUP_STAGES: Record<number, number> = {
  1: 50,
  2: 100,
  3: 200,
  4: 400,
  5: 800,
  6: 1500,
  7: 2500,
  8: 4000,
  9: 6000,
  10: 10000,
  11: 15000,
  12: 25000,
  13: 40000,
  14: 60000,
  15: 1000000, // Illimité
};

export interface WarmupCheckResult {
  allowed: boolean;
  stage: number;
  currentCountToday: number;
  maxAllowedToday: number;
  remainingToday: number;
  message?: string | undefined;
}

/**
 * Vérifie et incrémente le quota de warm-up journalier d'un domaine ou d'une organisation.
 */
export async function checkWarmupQuota(
  organizationId: string,
  fromEmail?: string,
): Promise<WarmupCheckResult> {
  const domainPart = fromEmail?.includes('@')
    ? fromEmail.split('@')[1]?.toLowerCase().trim()
    : undefined;

  let domain = domainPart
    ? await prisma.emailDomain.findFirst({
        where: { organizationId, domain: domainPart },
      })
    : null;

  if (!domain) {
    domain = await prisma.emailDomain.findFirst({
      where: { organizationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  // Si le domaine n'active pas le warmup, pas de limitation restrictive
  if (domain && !domain.warmupEnabled) {
    return {
      allowed: true,
      stage: domain.warmupStage,
      currentCountToday: 0,
      maxAllowedToday: Infinity,
      remainingToday: Infinity,
    };
  }

  const stage =
    domain?.warmupStage && domain.warmupStage >= 1 && domain.warmupStage <= 15
      ? domain.warmupStage
      : 1;
  const maxAllowedToday = WARMUP_STAGES[stage] ?? 50;

  // Calcul du volume envoyé depuis minuit UTC aujourd'hui
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const currentCountToday = await prisma.emailLog.count({
    where: {
      organizationId,
      status: { in: ['SENT', 'DELIVERED', 'OPENED', 'CLICKED'] },
      createdAt: { gte: startOfDay },
      ...(domain ? { fromEmail: { endsWith: `@${domain.domain}` } } : {}),
    },
  });

  const remainingToday = Math.max(0, maxAllowedToday - currentCountToday);
  const allowed = currentCountToday < maxAllowedToday;

  if (!allowed) {
    log.warn('[WarmupGuard] Quota journalier de Warm-up atteint', {
      organizationId,
      domain: domain?.domain,
      stage,
      currentCountToday,
      maxAllowedToday,
    });
  }

  return {
    allowed,
    stage,
    currentCountToday,
    maxAllowedToday,
    remainingToday,
    message: allowed
      ? undefined
      : `Quota Warm-up dépassé pour le palier ${stage} (${currentCountToday}/${maxAllowedToday} emails envoyés aujourd'hui).`,
  };
}
