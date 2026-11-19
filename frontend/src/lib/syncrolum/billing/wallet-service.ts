import { prisma } from '@/lib/server/prisma';

/**
 * Débite un Wallet de manière atomique sous niveau d'isolation Serializable.
 * Utilise un updateMany conditionnel (balanceCents >= amountCents) comme verrou logique
 * interdisant mathématiquement toute double-dépense et tout solde négatif (F-01/F-02).
 */
export async function debitWalletAtomically(
  organizationId: string,
  amountCents: number,
  reference: string,
  currency: string = 'XOF',
) {
  if (amountCents <= 0) {
    throw new Error('Le montant du débit doit être supérieur à zéro.');
  }

  return await prisma.$transaction(
    async (tx) => {
      // 1. Débit conditionnel atomique (échoue si solde insuffisant)
      const updateResult = await tx.wallet.updateMany({
        where: {
          organizationId,
          currency,
          balanceCents: { gte: amountCents }, // LE VERROU LOGIQUE
        },
        data: {
          balanceCents: { decrement: amountCents },
        },
      });

      if (updateResult.count === 0) {
        throw new Error('Fonds insuffisants ou Wallet inexistant.');
      }

      // 2. Récupération de l'ID du wallet (updateMany ne retourne pas l'enregistrement)
      const wallet = await tx.wallet.findUnique({
        where: { organizationId_currency: { organizationId, currency } },
      });

      if (!wallet) {
        throw new Error('Wallet introuvable après mise à jour.');
      }

      // 3. Écriture immuable dans le Grand Livre (Ledger)
      const ledger = await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          type: 'DEBIT',
          amountCents,
          status: 'COMPLETED',
          reference,
        },
      });

      return ledger;
    },
    { isolationLevel: 'Serializable' },
  );
}
