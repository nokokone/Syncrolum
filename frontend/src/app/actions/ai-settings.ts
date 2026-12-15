'use server';

import { prisma } from '@/lib/server/prisma';
import type { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireActionOrg } from '@/lib/server/tenant/action-org';

// Typage strict du Payload envoyé par le front-end
export interface AISettingsPayload {
  isAiEnabled: boolean;
  agentName: string;
  tone: 'CHALEUREUX' | 'PRO' | 'DIRECT';
  objective: 'PLAN_48H' | 'CALL' | 'FAQ';
  customRules: string;
}

/**
 * Met à jour la configuration du "Cerveau" IA d'un sous-compte
 */
export async function updateAISettings(
  requestedOrgId: string,
  settings: AISettingsPayload,
): Promise<{
  success: boolean;
  message?: string;
  data?: unknown;
  error?: string;
}> {
  try {
    // 1. Validation de sécurité : session + accès réel à l'organisation
    // (l'identifiant envoyé par le navigateur n'est qu'un candidat).
    if (!requestedOrgId) {
      throw new Error('Identifiant du sous-compte manquant.');
    }
    const { organizationId } = await requireActionOrg(requestedOrgId);

    // 2. Écriture atomique dans Neon PostgreSQL
    const updatedOrg = await prisma.organization.update({
      where: { id: organizationId },
      data: {
        ai_settings: settings as unknown as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        ai_settings: true,
      },
    });

    // 3. Invalidation du cache de Next.js
    revalidatePath('/app/settings/ai');
    revalidatePath('/app/settings');
    revalidatePath('/app/ai-agents');

    return {
      success: true,
      message: 'Configuration IA sauvegardée avec succès.',
      data: updatedOrg.ai_settings,
    };
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('[AI Settings] Erreur de sauvegarde :', errorMsg);
    return {
      success: false,
      error: "Impossible de mettre à jour le cerveau de l'IA.",
    };
  }
}
