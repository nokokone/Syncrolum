/**
 * Syncrolum Alpha Launch — Provisioning Script for the 5 Beta-Testing Leaders.
 *
 * Automates account creation, organization provisioning, multi-tenant
 * membership, Infinity Plan activation (30 days), and pre-configures
 * the Zero-to-Hero Onboarding DAG Workflow for each leader.
 *
 * Usage:
 *   pnpm tsx scripts/seed-alpha-leaders.ts [--dry-run]
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

export interface AlphaLeaderInput {
  name: string;
  email: string;
  phone: string;
  tempPassword: string;
  agencyName: string;
  slug: string;
}

export const DEFAULT_ALPHA_LEADERS: AlphaLeaderInput[] = [
  {
    name: 'Yeo Mamadou',
    email: 'yeo.mamadou@syncrolum.com',
    phone: '+2250701020304',
    tempPassword: 'AlphaLeader2026!Yeo',
    agencyName: 'Elite Business Abidjan',
    slug: 'elite-abidjan',
  },
  {
    name: 'Awa',
    email: 'awa.leader@syncrolum.com',
    phone: '+2250505060708',
    tempPassword: 'AlphaLeader2026!Awa',
    agencyName: 'Impact Global Network',
    slug: 'impact-global',
  },
  {
    name: 'Diarrasouba Fousséni',
    email: 'fousseni.diarrasouba@syncrolum.com',
    phone: '+2250102030405',
    tempPassword: 'AlphaLeader2026!Fousseni',
    agencyName: 'Pro Momentum Afrique',
    slug: 'pro-momentum',
  },
  {
    name: 'Abdoulaye',
    email: 'abdoulaye.leader@syncrolum.com',
    phone: '+2250708091011',
    tempPassword: 'AlphaLeader2026!Abdoulaye',
    agencyName: 'Visionary Leaders Group',
    slug: 'visionary-leaders',
  },
  {
    name: 'Diarrasouba Djakaridja',
    email: 'djakaridja.diarrasouba@syncrolum.com',
    phone: '+2250504030201',
    tempPassword: 'AlphaLeader2026!Djakaridja',
    agencyName: 'Ascension Capital MLM',
    slug: 'ascension-capital',
  },
];

export function getOnboardingWorkflowPayload(productId: string = 'prod_pack_pro') {
  return {
    id: 'wf_onboarding_vip',
    name: 'Séquence Post-Achat : Pack Business Pro',
    trigger: {
      type: 'ORDER_COMPLETED',
      filters: { productId },
    },
    nodes: [
      {
        id: 'node_1_tag',
        type: 'ACTION',
        actionType: 'ADD_TAG',
        config: {
          tags: ['Client VIP', 'Pack Pro'],
        },
      },
      {
        id: 'node_2_sms',
        type: 'ACTION',
        actionType: 'SEND_SMS',
        config: {
          message:
            "Félicitations {{contact.name}} et bienvenue dans l'équipe ! 🚀 Ton paiement de {{order.amount}} est validé. Voici ton accès pour démarrer ton Plan 48h : https://syncrolum.app/start/{{contact.id}} À très vite, {{distributor.name}}.",
        },
      },
      {
        id: 'node_3_wait',
        type: 'WAIT',
        config: {
          amount: 24,
          unit: 'HOURS',
        },
      },
      {
        id: 'node_4_condition',
        type: 'CONDITION',
        config: {
          logicalOperator: 'AND',
          rules: [
            {
              field: 'contact.tags',
              operator: 'CONTAINS',
              value: 'Plan 48h Démarré',
            },
          ],
        },
      },
      {
        id: 'node_5a_email_success',
        type: 'ACTION',
        actionType: 'SEND_EMAIL',
        config: {
          subject: 'Étape suivante validée ! 🔥',
          body: "Bravo {{contact.name}}, j'ai vu que tu avais configuré ton tunnel. On passe à l'acquisition !",
        },
      },
      {
        id: 'node_5b_sms_reminder',
        type: 'ACTION',
        actionType: 'SEND_SMS',
        config: {
          message:
            "Coucou {{contact.name}}, tu es bloqué(e) ? Je vois que tu n'as pas encore validé ton Plan 48h. Dis-moi si tu as besoin d'aide pour configurer ton tunnel !",
        },
      },
    ],
    edges: [
      { source: 'TRIGGER', target: 'node_1_tag' },
      { source: 'node_1_tag', target: 'node_2_sms' },
      { source: 'node_2_sms', target: 'node_3_wait' },
      { source: 'node_3_wait', target: 'node_4_condition' },
      { source: 'node_4_condition', sourceHandle: 'TRUE', target: 'node_5a_email_success' },
      { source: 'node_4_condition', sourceHandle: 'FALSE', target: 'node_5b_sms_reminder' },
    ],
  };
}

export interface SeedDeps {
  prisma?: PrismaClient;
}

export async function seedAlphaLeaders(
  leaders: AlphaLeaderInput[] = DEFAULT_ALPHA_LEADERS,
  options: { dryRun?: boolean } = {},
  deps: SeedDeps = {},
): Promise<{
  success: boolean;
  provisioned: Array<{ email: string; orgSlug: string; orgId: string }>;
}> {
  const prisma = deps.prisma ?? new PrismaClient();
  const dryRun = options.dryRun ?? false;
  const provisioned: Array<{ email: string; orgSlug: string; orgId: string }> = [];

  console.log(`\n🚀 [Syncrolum Alpha Launch] Provisioning ${leaders.length} Leaders...`);
  if (dryRun) console.log('⚠️ MODE DRY-RUN ACTIF : Aucune écriture en base de données.\n');

  try {
    for (const leader of leaders) {
      console.log(`\n▶ Configuration du Leader : ${leader.name} (${leader.email})`);

      const passwordHash = await bcrypt.hash(leader.tempPassword, 12);
      const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      if (dryRun) {
        console.log(`  [DryRun] User: ${leader.email}`);
        console.log(`  [DryRun] Organization: ${leader.agencyName} (slug: ${leader.slug})`);
        console.log(`  [DryRun] Plan: INFINITY (Expire: ${thirtyDaysFromNow.toISOString()})`);
        console.log(`  [DryRun] DAG Workflow: Séquence Post-Achat Pack Pro`);
        provisioned.push({ email: leader.email, orgSlug: leader.slug, orgId: 'dry_run_id' });
        continue;
      }

      // 1. Create or update User
      const user = await prisma.user.upsert({
        where: { email: leader.email },
        update: {
          name: leader.name,
          passwordHash,
          status: 'ACTIVE',
          role: 'USER',
        },
        create: {
          email: leader.email,
          name: leader.name,
          passwordHash,
          status: 'ACTIVE',
          role: 'USER',
          emailVerifiedAt: new Date(), // Bypass email verification for instant onboarding
        },
      });

      // 2. Create or update Organization (Sub-account with INFINITY plan)
      const org = await prisma.organization.upsert({
        where: { slug: leader.slug },
        update: {
          name: leader.agencyName,
          plan: 'INFINITY',
          billingStatus: 'ACTIVE',
          trialEndsAt: thirtyDaysFromNow,
        },
        create: {
          name: leader.agencyName,
          slug: leader.slug,
          ownerId: user.id,
          kind: 'PRIMARY',
          plan: 'INFINITY',
          billingStatus: 'ACTIVE',
          trialEndsAt: thirtyDaysFromNow,
        },
      });

      // 3. Ensure OrganizationMember with OWNER role
      await prisma.organizationMember.upsert({
        where: { id: `member_${user.id}_${org.id}` },
        update: { role: 'OWNER' },
        create: {
          id: `member_${user.id}_${org.id}`,
          organizationId: org.id,
          userId: user.id,
          role: 'OWNER',
        },
      });

      // 4. Pre-instantiate the Onboarding DAG Workflow in Automation table
      const workflowPayload = getOnboardingWorkflowPayload();
      const existingAutomation = await prisma.automation.findFirst({
        where: {
          organizationId: org.id,
          name: workflowPayload.name,
        },
      });

      if (!existingAutomation) {
        await prisma.automation.create({
          data: {
            organizationId: org.id,
            name: workflowPayload.name,
            trigger: 'ORDER_COMPLETED',
            triggerConfig: workflowPayload.trigger.filters,
            action: 'WORKFLOW_DAG',
            actionConfig: {
              workflow: workflowPayload,
            },
            enabled: true,
          },
        });
        console.log(`  ✔ Workflow DAG Onboarding injecté dans l'organisation.`);
      }

      console.log(`  ✔ Leader et Sous-Compte provisionnés avec succès.`);
      provisioned.push({ email: user.email, orgSlug: org.slug, orgId: org.id });
    }

    console.log(`\n======================================================================`);
    console.log(`✔ Lancement Alpha Privé : ${provisioned.length} Leaders configurés avec succès !`);
    console.log(`======================================================================\n`);

    return { success: true, provisioned };
  } finally {
    if (!deps.prisma) {
      await prisma.$disconnect();
    }
  }
}

// CLI entrypoint execution guard
if (process.argv[1]?.endsWith('seed-alpha-leaders.ts')) {
  const isDryRun = process.argv.includes('--dry-run');
  seedAlphaLeaders(DEFAULT_ALPHA_LEADERS, { dryRun: isDryRun })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Erreur lors du provisioning Alpha:', err);
      process.exit(1);
    });
}
