import { describe, it, expect, beforeEach, vi } from 'vitest';
import { processSuccessfulPayment } from './payment-processor';
import { getRedis } from '@/lib/server/redis';
import { fireAutomations } from '@/lib/syncrolum/automations';
import type { Redis } from '@upstash/redis';

const mockTransactionFindFirst = vi.fn();
const mockTransactionUpdate = vi.fn();
const mockOrderFindUnique = vi.fn();
const mockOrderUpdate = vi.fn();
const mockContactUpdate = vi.fn();
const mockWalletFindUnique = vi.fn();
const mockWalletCreate = vi.fn();
const mockWalletUpdate = vi.fn();
const mockLedgerEntryCreate = vi.fn();

const mockRedis = {
  set: vi.fn().mockResolvedValue('OK'),
};

vi.mock('@/lib/server/redis', () => ({
  getRedis: vi.fn(),
}));

vi.mock('@/lib/syncrolum/automations', () => ({
  fireAutomations: vi.fn(),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    $transaction: (callback: (tx: unknown) => unknown) =>
      callback({
        transaction: {
          findFirst: (...args: unknown[]) => mockTransactionFindFirst(...args),
          update: (...args: unknown[]) => mockTransactionUpdate(...args),
        },
        order: {
          findUnique: (...args: unknown[]) => mockOrderFindUnique(...args),
          update: (...args: unknown[]) => mockOrderUpdate(...args),
        },
        contact: {
          update: (...args: unknown[]) => mockContactUpdate(...args),
        },
        wallet: {
          findUnique: (...args: unknown[]) => mockWalletFindUnique(...args),
          create: (...args: unknown[]) => mockWalletCreate(...args),
          update: (...args: unknown[]) => mockWalletUpdate(...args),
        },
        ledgerEntry: {
          create: (...args: unknown[]) => mockLedgerEntryCreate(...args),
        },
      }),
  },
}));

describe('PaymentProcessor (Hybride Produits vs Recharges Wallet)', () => {
  const orgId = 'org_sub_500';
  const gatewayRef = 'wave_charge_abc999';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);
  });

  describe('Sécurité Anti-Rejeu & Idempotence', () => {
    it('ignore la requête si la transaction est déjà marquée SUCCESS', async () => {
      mockTransactionFindFirst.mockResolvedValueOnce({
        id: 'tx_1',
        gatewayRef,
        status: 'SUCCESS', // Déjà traitée
      });

      const result = await processSuccessfulPayment(gatewayRef, 'ord_1', 'Wave');

      expect(result.success).toBe(true);
      expect(result.alreadyProcessed).toBe(true);
      expect(mockTransactionUpdate).not.toHaveBeenCalled();
      expect(mockOrderUpdate).not.toHaveBeenCalled();
      expect(mockWalletUpdate).not.toHaveBeenCalled();
    });

    it('ignore la requête si la commande est déjà marquée PAID', async () => {
      mockTransactionFindFirst.mockResolvedValueOnce({
        id: 'tx_1',
        gatewayRef,
        status: 'PENDING',
        order: { id: 'ord_1', status: 'PAID' },
      });

      const result = await processSuccessfulPayment(gatewayRef, 'ord_1', 'Wave');

      expect(result.success).toBe(true);
      expect(result.alreadyPaid).toBe(true);
      expect(mockWalletUpdate).not.toHaveBeenCalled();
    });
  });

  describe('Routeur Métier : Recharge de Wallet (SYS_WALLET_TOPUP)', () => {
    it('crédite le Wallet, écrit au Grand Livre et synchronise Upstash Redis sans déclencher de DAG', async () => {
      mockTransactionFindFirst.mockResolvedValueOnce({
        id: 'tx_topup_1',
        gatewayRef,
        status: 'PENDING',
        order: {
          id: 'ord_topup_100',
          status: 'PENDING',
          organizationId: orgId,
          productId: 'SYS_WALLET_TOPUP',
          amount: 10000, // 10 000 XOF
          currency: 'XOF',
        },
      });

      mockWalletFindUnique.mockResolvedValueOnce({
        id: 'w_1',
        organizationId: orgId,
        balanceCents: 5000,
      });

      mockWalletUpdate.mockResolvedValueOnce({
        id: 'w_1',
        balanceCents: 15000, // 5000 + 10000
      });

      mockLedgerEntryCreate.mockResolvedValueOnce({ id: 'led_1' });

      const result = await processSuccessfulPayment(gatewayRef, 'ord_topup_100', 'Wave');

      expect(result.success).toBe(true);
      expect(result.topup).toBe(true);
      expect(result.balanceCents).toBe(15000);

      // Statuts mis à jour
      expect(mockTransactionUpdate).toHaveBeenCalledWith({
        where: { id: 'tx_topup_1' },
        data: { status: 'SUCCESS' },
      });
      expect(mockOrderUpdate).toHaveBeenCalledWith({
        where: { id: 'ord_topup_100' },
        data: expect.objectContaining({ status: 'PAID', paymentMethod: 'Wave' }),
      });

      // Wallet crédité
      expect(mockWalletUpdate).toHaveBeenCalledWith({
        where: { id: 'w_1' },
        data: { balanceCents: { increment: 10000 } },
      });

      // Preuve comptable inscrite
      expect(mockLedgerEntryCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          walletId: 'w_1',
          type: 'CREDIT',
          serviceCategory: 'SMS',
          amountCents: 10000,
          description: expect.stringContaining(gatewayRef),
        }),
      });

      // Synchronisation Redis avec le nouveau solde
      expect(mockRedis.set).toHaveBeenCalledWith(`wallet:balance:${orgId}`, '15000', { ex: 60 });
      expect(mockRedis.set).toHaveBeenCalledWith(`rezoflow:wallet:balance:${orgId}`, '15000', {
        ex: 60,
      });

      // Aucune automatisation CRM/produit
      expect(mockContactUpdate).not.toHaveBeenCalled();
      expect(fireAutomations).not.toHaveBeenCalled();
    });
  });

  describe('Routeur Métier : Vente Produit / Pack Business', () => {
    it('avance le Contact à CUSTOMER et réveille le moteur de Workflows DAG', async () => {
      mockTransactionFindFirst.mockResolvedValueOnce({
        id: 'tx_prod_1',
        gatewayRef,
        status: 'PENDING',
        order: {
          id: 'ord_pack_vip',
          status: 'PENDING',
          organizationId: orgId,
          productId: 'prod_pack_pro_123',
          contactId: 'contact_prospect_42',
          amount: 45000,
          currency: 'XOF',
        },
      });

      const result = await processSuccessfulPayment(gatewayRef, 'ord_pack_vip', 'Orange Money');

      expect(result.success).toBe(true);
      expect(result.topup).toBe(false);

      // Contact mis à jour
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: 'contact_prospect_42' },
        data: { stage: 'CUSTOMER' },
      });

      // Workflow DAG ORDER_COMPLETED réveillé
      expect(fireAutomations).toHaveBeenCalledWith(
        orgId,
        'ORDER_COMPLETED',
        expect.objectContaining({
          contactId: 'contact_prospect_42',
          orderId: 'ord_pack_vip',
          productId: 'prod_pack_pro_123',
          amountCents: 45000,
        }),
      );

      // Wallet non modifié
      expect(mockWalletUpdate).not.toHaveBeenCalled();
    });
  });
});
