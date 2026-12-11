import { prismaMock } from '@/test-utils/prisma-mock';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import {
  listPhoneNumbers,
  buyPhoneNumber,
  updatePhoneNumber,
  deletePhoneNumber,
  searchAvailableNumbers,
  listNumberPools,
  createNumberPool,
  deleteNumberPool,
  listVerifiedCallerIds,
  createVerifiedCallerId,
  verifyCallerIdOtp,
  deleteVerifiedCallerId,
  listRegulatoryBundles,
  createRegulatoryBundle,
  deleteRegulatoryBundle,
  getPhoneAdvancedSettings,
  updatePhoneAdvancedSettings,
  getPhoneUsage,
} from '@/lib/server/phone/service';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Phone System Service — Business Logic', () => {
  const orgId = 'org_test_123';

  describe('1. Search Available Numbers (searchAvailableNumbers)', () => {
    it('renvoie des numéros pour la Côte d’Ivoire par défaut', () => {
      const results = searchAvailableNumbers({ countryCode: 'CI' });
      expect(results.length).toBeGreaterThan(0);
      expect(results[0]?.countryCode).toBe('CI');
      expect(results[0]?.e164Number.startsWith('+225')).toBe(true);
      expect(results[0]?.capabilities).toContain('VOICE');
    });

    it('filtre par type de numéro (TOLL_FREE)', () => {
      const results = searchAvailableNumbers({
        countryCode: 'US',
        types: ['TOLL_FREE'],
      });
      expect(results.every((r) => r.numberType === 'TOLL_FREE')).toBe(true);
    });

    it('filtre par capacités (VOICE + SMS + MMS)', () => {
      const results = searchAvailableNumbers({
        countryCode: 'FR',
        capabilities: ['VOICE', 'SMS', 'MMS'],
      });
      expect(
        results.every(
          (r) =>
            r.capabilities.includes('VOICE') &&
            r.capabilities.includes('SMS') &&
            r.capabilities.includes('MMS'),
        ),
      ).toBe(true);
    });

    it('filtre par query et correspondance START', () => {
      const results = searchAvailableNumbers({
        countryCode: 'CI',
        query: '07',
        matchTo: 'START',
      });
      expect(results.every((r) => r.nationalNumber.startsWith('07'))).toBe(true);
    });
  });

  describe('2. Phone Numbers Management', () => {
    it('achète un numéro et le définit par défaut s’il est le premier', async () => {
      prismaMock.phoneNumber.findFirst.mockResolvedValueOnce(null);
      prismaMock.phoneNumber.count.mockResolvedValueOnce(0);

      const mockCreated = {
        id: 'num_1',
        organizationId: orgId,
        e164Number: '+22507014589',
        countryCode: 'CI',
        isDefault: true,
        monthlyPriceCents: 115,
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          phoneNumber: {
            updateMany: vi.fn(),
            create: vi.fn().mockResolvedValue(mockCreated),
          },
        };
        return callback(tx);
      });

      const res = await buyPhoneNumber(orgId, {
        e164Number: '+22507014589',
        countryCode: 'CI',
        friendlyName: 'Ligne Principale',
      });

      expect(res.id).toBe('num_1');
      expect(res.isDefault).toBe(true);
    });

    it('rejette l’achat si le numéro est déjà actif dans l’organisation', async () => {
      prismaMock.phoneNumber.findFirst.mockResolvedValueOnce({
        id: 'num_existing',
        e164Number: '+22507014589',
        status: 'ACTIVE',
      } as any);

      await expect(
        buyPhoneNumber(orgId, {
          e164Number: '+22507014589',
          countryCode: 'CI',
        }),
      ).rejects.toThrow('déjà configuré');
    });

    it('met à jour la configuration et gère isDefault unique', async () => {
      prismaMock.phoneNumber.findFirst.mockResolvedValueOnce({
        id: 'num_2',
        organizationId: orgId,
      } as any);

      const mockUpdated = {
        id: 'num_2',
        friendlyName: 'Support Client VIP',
        forwardingNumber: '+22507112233',
        isDefault: true,
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          phoneNumber: {
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
            update: vi.fn().mockResolvedValue(mockUpdated),
          },
        };
        return callback(tx);
      });

      const res = await updatePhoneNumber(orgId, 'num_2', {
        friendlyName: 'Support Client VIP',
        forwardingNumber: '+22507112233',
        isDefault: true,
      });

      expect(res.friendlyName).toBe('Support Client VIP');
      expect(res.isDefault).toBe(true);
    });

    it('supprime un numéro et promeut un autre par défaut s’il était default', async () => {
      prismaMock.phoneNumber.findFirst
        .mockResolvedValueOnce({
          id: 'num_def',
          organizationId: orgId,
          isDefault: true,
        } as any)
        .mockResolvedValueOnce({
          id: 'num_next',
          organizationId: orgId,
          isDefault: false,
        } as any);

      prismaMock.phoneNumber.delete.mockResolvedValueOnce({ id: 'num_def' } as any);
      prismaMock.phoneNumber.update.mockResolvedValueOnce({
        id: 'num_next',
        isDefault: true,
      } as any);

      const res = await deletePhoneNumber(orgId, 'num_def');
      expect(res.success).toBe(true);
      expect(prismaMock.phoneNumber.delete).toHaveBeenCalledWith({ where: { id: 'num_def' } });
      expect(prismaMock.phoneNumber.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'num_next' },
          data: { isDefault: true },
        }),
      );
    });
  });

  describe('3. Number Pools', () => {
    it('crée un pool de numéros avec taille et options de suivi', async () => {
      const mockPool = {
        id: 'pool_1',
        organizationId: orgId,
        name: 'Pool Ads 2026',
        trackingOption: 'PPC_SEARCH',
        poolSize: 4,
        forwardingNumber: '+22507998877',
        numbers: ['+22507111111', '+22507222222', '+22507333333', '+22507444444'],
      };

      prismaMock.numberPool.create.mockResolvedValueOnce(mockPool as any);

      const res = await createNumberPool(orgId, {
        name: 'Pool Ads 2026',
        trackingOption: 'PPC_SEARCH',
        poolSize: 4,
        forwardingNumber: '+22507998877',
      });

      expect(res.id).toBe('pool_1');
      expect(res.trackingOption).toBe('PPC_SEARCH');
      expect(prismaMock.numberPool.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: orgId,
            poolSize: 4,
          }),
        }),
      );
    });

    it('supprime un pool de numéros', async () => {
      prismaMock.numberPool.findFirst.mockResolvedValueOnce({
        id: 'pool_1',
        organizationId: orgId,
      } as any);
      prismaMock.numberPool.delete.mockResolvedValueOnce({ id: 'pool_1' } as any);

      const res = await deleteNumberPool(orgId, 'pool_1');
      expect(res.success).toBe(true);
    });
  });

  describe('4. Verified Caller IDs', () => {
    it('génère un OTP pour un nouvel identifiant d’appelant', async () => {
      prismaMock.verifiedCallerId.findFirst.mockResolvedValueOnce(null);
      prismaMock.verifiedCallerId.create.mockResolvedValueOnce({
        id: 'cid_1',
        phoneNumber: '+22507000000',
        status: 'PENDING',
      } as any);

      const res = await createVerifiedCallerId(orgId, '+22507000000', 'Ligne Directe');
      expect(res.status).toBe('PENDING');
      expect(prismaMock.verifiedCallerId.create).toHaveBeenCalledTimes(1);
    });

    it('valide l’OTP et passe le statut à VERIFIED', async () => {
      const rawCode = '654321';
      const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');

      prismaMock.verifiedCallerId.findFirst.mockResolvedValueOnce({
        id: 'cid_1',
        organizationId: orgId,
        otpCodeHash: codeHash,
      } as any);

      prismaMock.verifiedCallerId.update.mockResolvedValueOnce({
        id: 'cid_1',
        status: 'VERIFIED',
        verifiedAt: new Date(),
      } as any);

      const res = await verifyCallerIdOtp(orgId, 'cid_1', rawCode);
      expect(res.status).toBe('VERIFIED');
    });

    it('rejette un code OTP erroné', async () => {
      const codeHash = crypto.createHash('sha256').update('123456').digest('hex');

      prismaMock.verifiedCallerId.findFirst.mockResolvedValueOnce({
        id: 'cid_1',
        organizationId: orgId,
        otpCodeHash: codeHash,
      } as any);

      await expect(verifyCallerIdOtp(orgId, 'cid_1', '000000')).rejects.toThrow('incorrect');
    });
  });

  describe('5. Regulatory Bundles', () => {
    it('crée un dossier réglementaire KYC', async () => {
      const mockBundle = {
        id: 'reg_1',
        organizationId: orgId,
        friendlyName: 'Siège Plateau',
        status: 'SUBMITTED',
      };

      prismaMock.regulatoryBundle.create.mockResolvedValueOnce(mockBundle as any);

      const res = await createRegulatoryBundle(orgId, {
        friendlyName: 'Siège Plateau',
        countryCode: 'CI',
        businessName: 'Syncrolum SARL',
        addressLine: 'Avenue Chardy',
        city: 'Abidjan',
        postalCode: '01 BP 1000',
      });

      expect(res.id).toBe('reg_1');
      expect(res.status).toBe('SUBMITTED');
    });
  });

  describe('6. Advanced Settings', () => {
    it('récupère ou initialise les paramètres avancés', async () => {
      prismaMock.phoneAdvancedSettings.findUnique.mockResolvedValueOnce({
        id: 'adv_1',
        organizationId: orgId,
        missedCallTextBackEnabled: true,
        smsOptOutKeywords: 'STOP, ARRET',
      } as any);

      const res = await getPhoneAdvancedSettings(orgId);
      expect(res.missedCallTextBackEnabled).toBe(true);
      expect(res.smsOptOutKeywords).toBe('STOP, ARRET');
    });

    it('met à jour les paramètres avancés (Missed Call Text Back et conformité STOP)', async () => {
      prismaMock.phoneAdvancedSettings.findUnique.mockResolvedValueOnce({
        id: 'adv_1',
        organizationId: orgId,
      } as any);
      prismaMock.phoneAdvancedSettings.update.mockResolvedValueOnce({
        id: 'adv_1',
        missedCallTextBackEnabled: true,
        missedCallTextBackMessage: 'Appel manqué, nous vous rappelons.',
        smsComplianceOptOutEnabled: true,
      } as any);

      const res = await updatePhoneAdvancedSettings(orgId, {
        missedCallTextBackEnabled: true,
        missedCallTextBackMessage: 'Appel manqué, nous vous rappelons.',
      });

      expect(res.missedCallTextBackEnabled).toBe(true);
      expect(res.missedCallTextBackMessage).toBe('Appel manqué, nous vous rappelons.');
    });
  });

  describe('7. Phone Usage Summary', () => {
    it('agrège les statistiques de consommation d’appels et SMS', async () => {
      prismaMock.phoneNumber.findMany.mockResolvedValueOnce([
        {
          id: 'num_1',
          e164Number: '+22507010203',
          friendlyName: 'Ligne 1',
          numberType: 'MOBILE',
          monthlyPriceCents: 115,
        },
        {
          id: 'num_2',
          e164Number: '+22507040506',
          friendlyName: 'Ligne 2',
          numberType: 'LOCAL',
          monthlyPriceCents: 115,
        },
      ] as any);

      const usage = await getPhoneUsage(orgId, 30);
      expect(usage.activeNumbersCount).toBe(2);
      expect(usage.numbersCostCents).toBe(230);
      expect(usage.calls.totalMinutes).toBeGreaterThan(0);
      expect(usage.sms.total).toBeGreaterThan(0);
      expect(usage.dailyHistory.length).toBe(7);
    });
  });
});
