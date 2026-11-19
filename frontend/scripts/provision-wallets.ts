import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const LAUNCH_CREDIT_CONFIG: Record<string, number> = {
  INFINITY: 15_000, // 15 000 XOF pour les Leaders Fondateurs
  AGENCY: 15_000,
  PRO: 5_000,
  GROWTH: 5_000,
  STARTER: 5_000, // Dotation de bienvenue promotionnelle Alpha
};

export async function provisionWallets(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any,
  options: { isDryRun?: boolean } = {},
) {
  const isDryRun = Boolean(options.isDryRun);
  console.log(`[Wallet Provisioning] Démarrage ${isDryRun ? '(MODE DRY-RUN)' : '(MODE RÉEL)'}`);

  const orgs = await client.organization.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      plan: true,
      wallets: {
        where: { currency: 'XOF' },
        take: 1,
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  let createdWalletsCount = 0;
  let creditedWalletsCount = 0;
  let totalCreditedXof = 0;

  for (const org of orgs) {
    const targetCredit = LAUNCH_CREDIT_CONFIG[org.plan || 'STARTER'] ?? 5_000;
    const existingWallet = org.wallets?.[0] ?? null;
    const currentBalance = existingWallet?.balanceCents ?? 0;
    const diff = targetCredit - currentBalance;

    if (diff <= 0) {
      console.log(
        `[PASS] Org ${org.name} (${org.plan}) a déjà un solde suffisant (${currentBalance} XOF >= ${targetCredit} XOF).`,
      );
      continue;
    }

    if (isDryRun) {
      console.log(
        `[DRY-RUN] Org ${org.name} (${org.plan}) -> Créditer ${diff} XOF (Solde final : ${targetCredit} XOF).`,
      );
      if (!existingWallet) createdWalletsCount++;
      creditedWalletsCount++;
      totalCreditedXof += diff;
      continue;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await client.$transaction(async (tx: any) => {
      let wallet = existingWallet;

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            organizationId: org.id,
            currency: 'XOF',
            balanceCents: 0,
          },
        });
        createdWalletsCount++;
      }

      // Incrémentation atomique du solde
      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balanceCents: { increment: diff },
        },
      });

      // Écriture immuable au Grand Livre
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          type: 'CREDIT',
          amountCents: diff,
          status: 'COMPLETED',
          serviceCategory: 'AI_TEXT',
          description: `Dotation de lancement AI Operating Engine (${org.plan || 'STARTER'} - Crédit offert)`,
          metadata: {
            plan: org.plan,
            orgSlug: org.slug,
            creditedBy: 'SYSTEM_LAUNCH_PROVISIONING',
          },
        },
      });

      creditedWalletsCount++;
      totalCreditedXof += diff;
      console.log(
        `[OK] Org ${org.name} (${org.plan}) : +${diff} XOF crédités (Nouveau solde : ${targetCredit} XOF).`,
      );
    });
  }

  console.log('\n--- Bilan Provisioning Portefeuilles ---');
  console.log(`Organisations analysées : ${orgs.length}`);
  console.log(`Portefeuilles créés     : ${createdWalletsCount}`);
  console.log(`Portefeuilles crédités  : ${creditedWalletsCount}`);
  console.log(`Total XOF distribué     : ${totalCreditedXof.toLocaleString('fr-FR')} XOF`);

  return {
    analyzedCount: orgs.length,
    createdWalletsCount,
    creditedWalletsCount,
    totalCreditedXof,
  };
}

const isCLI = typeof process !== 'undefined' && process.argv[1]?.includes('provision-wallets');
if (isCLI) {
  provisionWallets(prisma, { isDryRun: process.argv.includes('--dry-run') })
    .catch((e) => {
      console.error('[Wallet Provisioning] Erreur fatale :', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
