import { PrismaClient } from '@prisma/client';

export interface LegacyAiSettings {
  isAiEnabled?: boolean;
  agentName?: string;
  tone?: string;
  objective?: 'PLAN_48H' | 'CALL' | 'FAQ' | string;
  customRules?: string;
}

export const OBJECTIVE_TO_ROLE: Record<string, string> = {
  PLAN_48H: 'TRAINING',
  CALL: 'CLOSER',
  FAQ: 'SUPPORT',
};

export function buildLegacySystemPrompt(settings: LegacyAiSettings): string {
  const tone = settings.tone || 'CHALEUREUX';
  const objective = settings.objective || 'PLAN_48H';
  const customRules = settings.customRules?.trim();

  const baseLines = [
    `Tu es ${settings.agentName || 'Assistant Virtuel'}, l'agent IA officiel de l'organisation.`,
    `Ton de communication : ${tone}.`,
    `Objectif principal : ${objective}.`,
    `Appuie-toi strictement sur la base de connaissances fournie. Si tu ne connais pas la réponse ou si le prospect demande un humain, déclenche 'handover_to_human'.`,
  ];

  if (customRules) {
    baseLines.push(`\nRègles spécifiques de l'organisation :\n${customRules}`);
  }

  return baseLines.join('\n');
}

export interface MigrationResult {
  analyzedCount: number;
  migratedCount: number;
  skippedCount: number;
  errorCount: number;
}

export async function runAiSettingsMigration(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prismaClient: any,
  options: { isDryRun?: boolean } = {},
): Promise<MigrationResult> {
  const isDryRun = Boolean(options.isDryRun);
  console.log(
    `[Migration] Démarrage ai_settings -> AiAgent ${isDryRun ? '(MODE DRY-RUN)' : '(MODE RÉEL)'}`,
  );

  const organizations = await prismaClient.organization.findMany({
    select: {
      id: true,
      name: true,
      ai_settings: true,
      _count: { select: { aiAgents: true } },
    },
  });

  let migratedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const org of organizations) {
    // 1. Idempotence : si l'organisation a déjà au moins un AiAgent, on passe
    if (org._count.aiAgents > 0) {
      skippedCount++;
      continue;
    }

    const rawSettings = (
      org.ai_settings && typeof org.ai_settings === 'object' ? org.ai_settings : {}
    ) as LegacyAiSettings;

    const role = OBJECTIVE_TO_ROLE[rawSettings.objective || ''] || 'CLOSER';
    const agentName = rawSettings.agentName?.trim() || 'Assistant Virtuel';
    const isActive = Boolean(rawSettings.isAiEnabled);
    const tone = rawSettings.tone || 'CHALEUREUX';
    const systemPrompt = buildLegacySystemPrompt(rawSettings);

    if (isDryRun) {
      console.log(
        `[DRY-RUN] Org ${org.id} (${org.name}) -> Créer AiAgent "${agentName}" [role=${role}, active=${isActive}]`,
      );
      migratedCount++;
      continue;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await prismaClient.$transaction(async (tx: any) => {
        // 2. Création de l'agent migré
        const agent = await tx.aiAgent.create({
          data: {
            organizationId: org.id,
            name: agentName,
            role,
            modelProvider: 'openrouter',
            modelId: 'google/gemini-2.0-flash-001',
            systemPrompt,
            tone,
            ragThreshold: 0.35,
            allowedTools: ['book_appointment', 'apply_tag', 'handover_to_human'],
            isActive,
          },
        });

        // 3. Création ou récupération du dossier par défaut "Base Générale"
        let defaultFolder = await tx.knowledgeFolder.findFirst({
          where: { organizationId: org.id, name: 'Base Générale' },
        });

        if (!defaultFolder) {
          defaultFolder = await tx.knowledgeFolder.create({
            data: {
              organizationId: org.id,
              name: 'Base Générale',
            },
          });
        }

        // 4. Rattachement des anciens KnowledgeDocument orphelins à ce dossier
        await tx.knowledgeDocument.updateMany({
          where: { organization_id: org.id, folderId: null },
          data: { folderId: defaultFolder.id },
        });

        // 5. Autorisation d'accès RAG pour que l'agent migré lise immédiatement les docs existants
        await tx.agentKnowledgeAccess.create({
          data: {
            agentId: agent.id,
            folderId: defaultFolder.id,
          },
        });
      });

      migratedCount++;
      console.log(`[OK] Org ${org.id} (${org.name}) migrée avec succès.`);
    } catch (err) {
      errorCount++;
      console.error(`[ERREUR] Échec migration pour Org ${org.id} (${org.name}) :`, err);
    }
  }

  console.log('\n--- Bilan de migration ---');
  console.log(`Organisations analysées : ${organizations.length}`);
  console.log(`Migrées                 : ${migratedCount}`);
  console.log(`Ignorées (déjà migrées) : ${skippedCount}`);
  console.log(`Erreurs                 : ${errorCount}`);

  return {
    analyzedCount: organizations.length,
    migratedCount,
    skippedCount,
    errorCount,
  };
}

// Auto-run if executed as CLI entry point
const isCLI =
  typeof process !== 'undefined' && process.argv[1]?.includes('migrate-ai-settings-to-agents');
if (isCLI) {
  const prisma = new PrismaClient();
  runAiSettingsMigration(prisma, { isDryRun: process.argv.includes('--dry-run') })
    .then((res) => {
      if (res.errorCount > 0) {
        process.exitCode = 1;
      }
    })
    .catch((e) => {
      console.error('[Migration] Erreur fatale :', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
