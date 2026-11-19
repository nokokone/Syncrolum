import { describe, it, expect, beforeEach, vi } from 'vitest';
import { processOrderPaymentSuccess, processOrderPaymentFailure } from './orders';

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
    );

    // Marketing automation skipped for top-up
    expect(mockFireAutomations).not.toHaveBeenCalled();
    expect(mockContactUpdate).not.toHaveBeenCalled();
  });
});

describe('processOrderPaymentFailure', () => {
  it('updates Order and Transaction to FAILED', async () => {
    mockOrderFindFirst.mockResolvedValueOnce({
      id: 'order_fail_1',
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
});

