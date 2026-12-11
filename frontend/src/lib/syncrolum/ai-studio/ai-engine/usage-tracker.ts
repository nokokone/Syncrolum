/**
 * SYNCROLUM AI STUDIO — Usage Tracker & Credit Quotas
 * Gestion des quotas mensuels multi-tenants et débit des crédits de génération IA.
 */

import { prisma } from '@/lib/server/prisma';

export interface UsageCheckResult {
  allowed: boolean;
  remainingCredits: number;
  currentUsage: number;
  monthlyLimit: number;
}

export interface RecordUsageOptions {
  organizationId: string;
  userId?: string | null;
  projectId?: string | null;
  model: string;
  operation: string;
  promptTokens?: number;
  completionTokens?: number;
  creditsCharged?: number;
}

const DEFAULT_MONTHLY_LIMIT = 200; // 200 crédits par mois par défaut par organisation

export class UsageTracker {
  /**
   * Vérifie si l'organisation dispose de suffisamment de crédits pour le mois en cours
   */
  static async canConsumeCredits(
    organizationId: string,
    creditsNeeded: number = 1,
  ): Promise<UsageCheckResult> {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // Somme des crédits consommés ce mois-ci
    const usages = await prisma.aIStudioUsage.findMany({
      where: {
        organizationId,
        monthKey,
      },
      select: { creditsCharged: true },
    });

    const currentUsage = usages.reduce((sum, u) => sum + (u.creditsCharged || 0), 0);
    const monthlyLimit = DEFAULT_MONTHLY_LIMIT;
    const remainingCredits = Math.max(0, monthlyLimit - currentUsage);

    return {
      allowed: currentUsage + creditsNeeded <= monthlyLimit,
      remainingCredits,
      currentUsage,
      monthlyLimit,
    };
  }

  /**
   * Enregistre une consommation de crédits pour l'organisation
   */
  static async recordUsage(options: RecordUsageOptions) {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    return prisma.aIStudioUsage.create({
      data: {
        organizationId: options.organizationId,
        userId: options.userId ?? null,
        projectId: options.projectId ?? null,
        monthKey,
        model: options.model || 'syncrolum-ai-engine-v1',
        operation: options.operation || 'GENERATE_INITIAL',
        promptTokens: options.promptTokens || 0,
        completionTokens: options.completionTokens || 0,
        creditsCharged: options.creditsCharged ?? 1,
      },
    });
  }
}
