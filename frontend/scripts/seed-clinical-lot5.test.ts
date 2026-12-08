import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { seedClinicalLot5 } from './seed-clinical-lot5';

const mockLocationUpsert = vi.fn();
const mockSmartListUpsert = vi.fn();
const mockContactUpsert = vi.fn();
const mockOpportunityUpsert = vi.fn();
const mockEncounterUpsert = vi.fn();
const mockVitalUpsert = vi.fn();
const mockPrescriptionUpsert = vi.fn();
const mockInvoiceUpsert = vi.fn();
const mockPaymentUpsert = vi.fn();
const mockClosureUpsert = vi.fn();
const mockScheduleUpsert = vi.fn();
const mockTransferUpsert = vi.fn();
const mockFhirUpsert = vi.fn();
const mockDisconnect = vi.fn();

const mockPrisma = {
  locationAccount: {
    upsert: (...args: unknown[]) => mockLocationUpsert(...args),
  },
  smartList: {
    upsert: (...args: unknown[]) => mockSmartListUpsert(...args),
  },
  contact: {
    upsert: (...args: unknown[]) => mockContactUpsert(...args),
  },
  opportunity: {
    upsert: (...args: unknown[]) => mockOpportunityUpsert(...args),
  },
  clinicalEncounter: {
    upsert: (...args: unknown[]) => mockEncounterUpsert(...args),
  },
  triageVital: {
    upsert: (...args: unknown[]) => mockVitalUpsert(...args),
  },
  prescription: {
    upsert: (...args: unknown[]) => mockPrescriptionUpsert(...args),
  },
  invoice: {
    upsert: (...args: unknown[]) => mockInvoiceUpsert(...args),
  },
  paymentTransaction: {
    upsert: (...args: unknown[]) => mockPaymentUpsert(...args),
  },
  dailyCashClosure: {
    upsert: (...args: unknown[]) => mockClosureUpsert(...args),
  },
  payoutSchedule: {
    upsert: (...args: unknown[]) => mockScheduleUpsert(...args),
  },
  payoutTransfer: {
    upsert: (...args: unknown[]) => mockTransferUpsert(...args),
  },
  fhirAuditEvent: {
    upsert: (...args: unknown[]) => mockFhirUpsert(...args),
  },
  $disconnect: () => mockDisconnect(),
} as unknown as PrismaClient;

describe('Clinical Lot 5 Seeding Script (seed-clinical-lot5.ts)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runs safely in dry-run mode without database mutations', async () => {
    const result = await seedClinicalLot5({ dryRun: true }, { prisma: mockPrisma });

    expect(result.success).toBe(true);
    expect(result.location.externalLocationId).toBe('loc_abj_med_01');
    expect(result.contactsCount).toBe(4);
    expect(result.opportunitiesCount).toBe(4);

    expect(mockLocationUpsert).not.toHaveBeenCalled();
    expect(mockContactUpsert).not.toHaveBeenCalled();
    expect(mockOpportunityUpsert).not.toHaveBeenCalled();
    expect(mockEncounterUpsert).not.toHaveBeenCalled();
    expect(mockInvoiceUpsert).not.toHaveBeenCalled();
    expect(mockPaymentUpsert).not.toHaveBeenCalled();
    expect(mockFhirUpsert).not.toHaveBeenCalled();
  });

  it('executes database upserts across all 9 clinical modules when not in dry-run', async () => {
    mockLocationUpsert.mockResolvedValue({
      id: 'loc_abj_med_01_id',
      externalLocationId: 'loc_abj_med_01',
      name: 'Clinique Médicale Abidjan Nord',
    });
    mockEncounterUpsert.mockResolvedValue({ id: 'enc_test_id' });
    mockInvoiceUpsert.mockResolvedValue({ id: 'inv_test_id', invoiceNumber: 'INV-2024-00892' });

    const result = await seedClinicalLot5({ dryRun: false }, { prisma: mockPrisma });

    expect(result.success).toBe(true);
    expect(mockLocationUpsert).toHaveBeenCalledTimes(1);
    expect(mockSmartListUpsert).toHaveBeenCalledTimes(6);
    expect(mockContactUpsert).toHaveBeenCalledTimes(4);
    expect(mockOpportunityUpsert).toHaveBeenCalledTimes(4);
    expect(mockEncounterUpsert).toHaveBeenCalledTimes(2);
    expect(mockVitalUpsert).toHaveBeenCalledTimes(2);
    expect(mockPrescriptionUpsert).toHaveBeenCalledTimes(1);
    expect(mockInvoiceUpsert).toHaveBeenCalledTimes(1);
    expect(mockPaymentUpsert).toHaveBeenCalledTimes(1);
    expect(mockClosureUpsert).toHaveBeenCalledTimes(1);
    expect(mockScheduleUpsert).toHaveBeenCalledTimes(1);
    expect(mockTransferUpsert).toHaveBeenCalledTimes(1);
    expect(mockFhirUpsert).toHaveBeenCalledTimes(1);
  });
});
