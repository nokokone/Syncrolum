import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  paidAmountCoversOrder,
  processOrderPaymentSuccess,
  processOrderPaymentFailure,
} from './orders';

const mockOrderFindFirst = vi.fn();
const mockOrderUpdate = vi.fn();
const mockTransactionUpdateMany = vi.fn();
const mockContactUpdate = vi.fn();
const mockFireAutomations = vi.fn();
const mockCreditWallet = vi.fn();
const mockWalletFindUnique = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    order: {
      findFirst: (...args: unknown[]) => mockOrderFindFirst(...args),
      update: (...args: unknown[]) => mockOrderUpdate(...args),
    },
    transaction: {
      updateMany: (...args: unknown[]) => mockTransactionUpdateMany(...args),
    },
    contact: {
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    wallet: {
      findUnique: (...args: unknown[]) => mockWalletFindUnique(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/automations', () => ({
  fireAutomations: (...args: unknown[]) => mockFireAutomations(...args),
}));

vi.mock('@/lib/syncrolum/billing/wallet', () => ({
  creditWallet: (...args: unknown[]) => mockCreditWallet(...args),
}));

vi.mock('@/lib/server/redis', () => ({
  getRedis: vi.fn(),
}));

beforeEach(() => {
  mockOrderFindFirst.mockReset();
  mockOrderUpdate.mockReset();
  mockTransactionUpdateMany.mockReset();
  mockContactUpdate.mockReset();
  mockFireAutomations.mockReset();
  mockCreditWallet.mockReset();
  mockWalletFindUnique.mockReset();
});

describe('processOrderPaymentSuccess', () => {
  it('updates Order to PAID, Transaction to SUCCESS, Contact to CUSTOMER and triggers ORDER_COMPLETED DAG workflow', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_100',
      status: 'PENDING',
      organizationId: 'org_sub_10',
      contactId: 'contact_50',
      productId: 'prod_99',
      amount: 45000,
      currency: 'XOF',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'order_100',
      gatewayRef: 'ref_stripe_pi_123',
      paymentMethod: 'CARD',
    });

    expect(result.success).toBe(true);
    expect(result.orderId).toBe('order_100');

    // 1. Order updated
    expect(mockOrderUpdate).toHaveBeenCalledWith({
      where: { id: 'order_100' },
      data: expect.objectContaining({
        status: 'PAID',
        paymentMethod: 'CARD',
      }),
    });

    // 2. Transaction updated
    expect(mockTransactionUpdateMany).toHaveBeenCalledWith({
      where: { orderId: 'order_100' },
      data: { status: 'SUCCESS' },
    });

    // 3. Contact advanced to CUSTOMER
    expect(mockContactUpdate).toHaveBeenCalledWith({
      where: { id: 'contact_50' },
      data: { stage: 'CUSTOMER' },
    });

    // 4. DAG Workflow ORDER_COMPLETED triggered
    expect(mockFireAutomations).toHaveBeenCalledWith(
      'org_sub_10',
      'ORDER_COMPLETED',
      expect.objectContaining({
        contactId: 'contact_50',
        orderId: 'order_100',
        productId: 'prod_99',
        amountCents: 45000,
        currency: 'XOF',
      }),
    );
  });

  it('is idempotent when order is already PAID', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_100',
      status: 'PAID', // Already processed
      organizationId: 'org_sub_10',
      contactId: 'contact_50',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'order_100',
    });

    expect(result.success).toBe(true);
    expect(result.alreadyPaid).toBe(true);
    expect(mockOrderUpdate).not.toHaveBeenCalled();
    expect(mockFireAutomations).not.toHaveBeenCalled();
  });

  it('credits the virtual Wallet and avoids firing marketing automations when order is of category TOPUP', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'topup_ord_555',
      status: 'PENDING',
      organizationId: 'org_leader_wave',
      contactId: null,
      productId: 'TOPUP',
      amount: 10000,
      currency: 'XOF',
    });

    mockCreditWallet.mockResolvedValueOnce({
      success: true,
      newBalanceCents: 24500,
      ledgerEntryId: 'led_wave_recharge',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'topup_ord_555',
      gatewayRef: 'wave_charge_abc123',
      paymentMethod: 'WAVE',
    });

    expect(result.success).toBe(true);
    expect(mockOrderUpdate).toHaveBeenCalledWith({
      where: { id: 'topup_ord_555' },
      data: expect.objectContaining({
        status: 'PAID',
        paymentMethod: 'WAVE',
      }),
    });

    // Wallet credited
    expect(mockCreditWallet).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationId: 'org_leader_wave',
        amountCents: 10000,
        description: expect.stringContaining('WAVE'),
      }),
      prisma,
    );

    // Le crédit s'exécute dans la transaction de l'appelant.
    expect(mockCreditWallet.mock.calls[0]?.[1]).toBe(prisma);

    // Marketing automation skipped for top-up
    expect(mockFireAutomations).not.toHaveBeenCalled();
    expect(mockContactUpdate).not.toHaveBeenCalled();
  });

  it('laisse remonter l’échec du crédit portefeuille pour annuler la transaction', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'topup_ord_fail',
      status: 'PENDING',
      organizationId: 'org_wave',
      contactId: null,
      productId: 'TOPUP',
      amount: 5000,
      currency: 'XOF',
    });
    mockCreditWallet.mockRejectedValueOnce(new Error('db down'));

    const { prisma } = await import('@/lib/server/prisma');
    await expect(
      processOrderPaymentSuccess(prisma, { orderId: 'topup_ord_fail', paymentMethod: 'WAVE' }),
    ).rejects.toThrow('db down');
  });

  it('refuse un paiement inférieur au montant de la commande', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_partial',
      status: 'PENDING',
      organizationId: 'org_1',
      contactId: 'contact_1',
      productId: 'prod_1',
      amount: 45000,
      currency: 'XOF',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'order_partial',
      amountPaid: 100,
      currencyPaid: 'xof',
    });

    expect(result).toEqual({
      success: false,
      orderId: 'order_partial',
      reason: 'AMOUNT_MISMATCH',
    });
    expect(mockOrderUpdate).not.toHaveBeenCalled();
    expect(mockCreditWallet).not.toHaveBeenCalled();
    expect(mockFireAutomations).not.toHaveBeenCalled();
  });

  it('refuse un paiement dans une autre devise', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_eur',
      status: 'PENDING',
      organizationId: 'org_1',
      contactId: null,
      productId: 'prod_1',
      amount: 45000,
      currency: 'XOF',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'order_eur',
      amountPaid: 45000,
      currencyPaid: 'eur',
    });

    expect(result.success).toBe(false);
    expect(result.reason).toBe('AMOUNT_MISMATCH');
    expect(mockOrderUpdate).not.toHaveBeenCalled();
  });

  it('accepte un paiement du bon montant (devise en minuscules côté Stripe)', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_ok',
      status: 'PENDING',
      organizationId: 'org_1',
      contactId: null,
      productId: 'prod_1',
      amount: 45000,
      currency: 'XOF',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'order_ok',
      amountPaid: 45000,
      currencyPaid: 'xof',
    });

    expect(result.success).toBe(true);
    expect(mockOrderUpdate).toHaveBeenCalled();
  });
});

describe('processOrderPaymentSuccess : appels des webhooks', () => {
  it('exécute crédit et automatisations quand l’appelant a déjà passé la commande en PAID', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'topup_settled',
      status: 'PAID',
      organizationId: 'org_bictorys',
      contactId: null,
      productId: 'TOPUP',
      amount: 5000,
      currency: 'XOF',
    });
    mockCreditWallet.mockResolvedValueOnce({ success: true, newBalanceCents: 5000 });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'topup_settled',
      paymentMethod: 'MOBILE_MONEY',
      settledByCaller: true,
    });

    expect(result.success).toBe(true);
    expect(result.alreadyPaid).toBeUndefined();
    expect(mockCreditWallet).toHaveBeenCalledTimes(1);
  });

  it('refuse une recharge réglée via un compte Stripe Connect', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'topup_connect',
      status: 'PENDING',
      organizationId: 'org_x',
      contactId: null,
      productId: 'TOPUP',
      amount: 5000,
      currency: 'XOF',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentSuccess(prisma, {
      orderId: 'topup_connect',
      refuseWalletTopup: true,
    });

    expect(result).toEqual({
      success: false,
      orderId: 'topup_connect',
      reason: 'TOPUP_NOT_ALLOWED',
    });
    expect(mockOrderUpdate).not.toHaveBeenCalled();
    expect(mockCreditWallet).not.toHaveBeenCalled();
  });
});

describe('paidAmountCoversOrder', () => {
  const order = { amount: 1000, currency: 'XOF' };
  it('accepte quand la passerelle ne donne pas de montant', () => {
    expect(paidAmountCoversOrder(order, undefined, undefined)).toBe(true);
  });
  it('accepte un montant égal ou supérieur', () => {
    expect(paidAmountCoversOrder(order, 1000, 'xof')).toBe(true);
    expect(paidAmountCoversOrder(order, 1200, 'XOF')).toBe(true);
  });
  it('refuse un montant inférieur, non entier, ou une autre devise', () => {
    expect(paidAmountCoversOrder(order, 999, 'XOF')).toBe(false);
    expect(paidAmountCoversOrder(order, 1000.5, 'XOF')).toBe(false);
    expect(paidAmountCoversOrder(order, 1000, 'EUR')).toBe(false);
  });
});

describe('processOrderPaymentFailure', () => {
  it('updates Order and Transaction to FAILED', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_fail_1',
      status: 'PENDING',
    });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentFailure(prisma, {
      orderId: 'order_fail_1',
      errorMessage: 'Solde insuffisant',
    });

    expect(result.success).toBe(true);
    expect(mockOrderUpdate).toHaveBeenCalledWith({
      where: { id: 'order_fail_1' },
      data: { status: 'FAILED' },
    });
    expect(mockTransactionUpdateMany).toHaveBeenCalledWith({
      where: { orderId: 'order_fail_1' },
      data: {
        status: 'FAILED',
        errorMessage: 'Solde insuffisant',
      },
    });
  });

  it('n’annule jamais une commande déjà payée (échec tardif ou rejoué)', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({ id: 'order_paid', status: 'PAID' });

    const { prisma } = await import('@/lib/server/prisma');
    const result = await processOrderPaymentFailure(prisma, { orderId: 'order_paid' });

    expect(result).toEqual({ success: true, orderId: 'order_paid', ignored: true });
    expect(mockOrderUpdate).not.toHaveBeenCalled();
    expect(mockTransactionUpdateMany).not.toHaveBeenCalled();
  });
});
