import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CURRENCY = 'XOF';
const GRANT_AMOUNT_XOF = Number(process.env.FOUNDER_GRANT_XOF ?? 5000); // 5 000 XOF par défaut (modifiable via env)
const GRANT_REFERENCE_PREFIX = 'LAUNCH_GRANT_V2_';

export async function seedFounderGrants(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any = prisma,
  options: { isDryRun?: boolean; forceCredit?: boolean } = {},
) {
  const isDryRun = Boolean(options.isDryRun);
  const forceCredit = Boolean(options.forceCredit);
  console.log(
    `[Wallet Seed] Dotation ${GRANT_AMOUNT_XOF} ${CURRENCY} ${isDryRun ? '(MODE DRY-RUN)' : '(MODE RÉEL)'}${forceCredit ? ' [FORCE=true]' : ''}`,
  );

  const organizations = await client.organization.findMany({
    select: { id: true, name: true, plan: true },
    orderBy: { createdAt: 'asc' },
  });

  let creditedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const org of organizations) {
    const grantRef = `${GRANT_REFERENCE_PREFIX}${org.id}`;

    try {
      // Vérification d'idempotence : recherche du wallet et des entrées de dotation
      const existingWallet = await client.wallet.findUnique({
        where: {
          organizationId_currency: {
            organizationId: org.id,
            currency: CURRENCY,
          },
        },
        include: {
          ledgerEntries: {
            where: {
              OR: [
                { reference: grantRef },
                { description: { contains: grantRef } },
                { description: { contains: 'Dotation de lancement' } },
              ],
            },
            take: 1,
          },
        },
      });

      // Si la dotation a déjà été versée et pas de forceCredit, on ignore
      if (!forceCredit && existingWallet && existingWallet.ledgerEntries.length > 0) {
        console.log(
          `[SKIP] ${org.name} (${org.id}) — Dotation déjà versée (Solde actuel : ${existingWallet.balanceCents} ${CURRENCY})`,
        );
        skippedCount++;
        continue;
      }

      if (isDryRun) {
        const action = existingWallet ? 'Créditer wallet existant' : 'Créer wallet + créditer';
        console.log(
          `[DRY-RUN] ${org.name} (${org.id}) -> ${action} (+${GRANT_AMOUNT_XOF} ${CURRENCY})`,
        );
        creditedCount++;
        continue;
      }

      // Transaction atomique : création/incrément du Wallet + écriture immuable au Grand Livre
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await client.$transaction(async (tx: any) => {
        const wallet = await tx.wallet.upsert({
          where: {
            organizationId_currency: {
              organizationId: org.id,
              currency: CURRENCY,
            },
          },
          create: {
            organizationId: org.id,
            currency: CURRENCY,
            balanceCents: GRANT_AMOUNT_XOF,
          },
          update: {
            balanceCents: { increment: GRANT_AMOUNT_XOF },
          },
        });

        await tx.ledgerEntry.create({
          data: {
            walletId: wallet.id,
            type: 'CREDIT',
            amountCents: GRANT_AMOUNT_XOF,
            status: 'COMPLETED',
            reference: grantRef,
            serviceCategory: 'AI_TEXT',
            description: `Dotation de lancement AI Operating Engine V2 [${grantRef}]`,
            metadata: {
              balanceAfterCents: wallet.balanceCents,
              grantRef,
              orgPlan: org.plan,
              grantedAt: new Date().toISOString(),
            },
          },
        });
      });

      console.log(`[OK] ${org.name} (${org.id}) crédité de +${GRANT_AMOUNT_XOF} ${CURRENCY}`);
      creditedCount++;
    } catch (err) {
      errorCount++;
      console.error(`[ERREUR] Échec pour ${org.name} (${org.id}) :`, err);
    }
  }

  console.log('\n--- Bilan Dotation Wallets ---');
  console.log(`Organisations analysées : ${organizations.length}`);
  console.log(`Créditées               : ${creditedCount}`);
  console.log(`Ignorées (déjà fait)    : ${skippedCount}`);
  console.log(`Erreurs                 : ${errorCount}`);

  return {
    analyzedCount: organizations.length,
    creditedCount,
    skippedCount,
    errorCount,
  };
}

const isCLI = typeof process !== 'undefined' && process.argv[1]?.includes('seed-founder-grants');
if (isCLI) {
  seedFounderGrants(prisma, {
    isDryRun: process.argv.includes('--dry-run'),
    forceCredit: process.argv.includes('--force'),
  })
    .catch((e) => {
      console.error('[Wallet Seed] Erreur fatale :', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
