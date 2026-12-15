/* eslint-disable @typescript-eslint/no-explicit-any -- Prisma mocks typed loosely, as in routes.test.ts. */
import { prismaMock } from '@/test-utils/prisma-mock';
import { mockNextCookies, __cookieStore } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';

mockNextCookies();

// Mock auth token creation and cookie setting
vi.mock('@/lib/server/auth', () => ({
  createAccessToken: vi.fn().mockResolvedValue('mock-access-token'),
  createRefreshToken: vi.fn().mockResolvedValue('mock-refresh-token'),
  setAuthCookies: vi.fn().mockResolvedValue(undefined),
  setCsrfCookie: vi.fn().mockResolvedValue('mock-csrf-token'),
  verifySessionSSR: vi.fn(),
}));

// Mock email sending
vi.mock('@/lib/server/email', () => ({
  createMailer: vi.fn().mockReturnValue({
    sendMail: vi.fn().mockResolvedValue(true),
  }),
}));

import {
  processSignup,
  setOnboardingPassword,
  verifyEmailOtp,
  updateOnboardingStepData,
  completeOnboarding,
} from '@/lib/server/onboarding/service';

beforeEach(() => {
  vi.clearAllMocks();
  __cookieStore.clear();
});

describe('Syncrolum Onboarding Service', () => {
  describe('Step 1 : Inscription Initiale (processSignup)', () => {
    it('crée un utilisateur et son profil d’onboarding lorsque le compte n’existe pas', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce(null);

      const mockCreatedUser = {
        id: 'usr_new_1',
        email: 'fondateur@agence.com',
        name: 'Alexandre Laurent',
        role: 'USER' as const,
        status: 'ACTIVE' as const,
        tokenVersion: 1,
        onboardingCompleted: false,
        onboardingStep: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        passwordHash: 'dummy',
        emailVerifiedAt: null,
        avatarUrl: null,
        phone: '+225 0700000000',
        twoFactorSecret: null,
        twoFactorEnabled: false,
      };

      const mockProfile = {
        id: 'prof_1',
        userId: 'usr_new_1',
        agencyId: null,
        companyName: 'Laurent Digital',
        fullName: 'Alexandre Laurent',
        phone: '+225 0700000000',
        selectedPlan: 'STARTER',
        billingAddress: null,
        billingCountry: null,
        billingState: null,
        billingCity: null,
        billingZip: null,
        usageType: null,
        plansToResell: false,
        industryCategory: null,
        industrySubcategory: null,
        customerCountRange: null,
        primaryFocus: [],
        existingPlatforms: [],
        completedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prismaMock.user.create.mockResolvedValueOnce(mockCreatedUser as any);
      prismaMock.onboardingProfile.upsert.mockResolvedValueOnce(mockProfile as any);

      const result = await processSignup({
        companyName: 'Laurent Digital',
        fullName: 'Alexandre Laurent',
        email: 'fondateur@agence.com',
        phone: '+225 0700000000',
        plan: 'STARTER',
        acceptedTerms: true,
      });

      expect(result.user.id).toBe('usr_new_1');
      expect(result.user.step).toBe(1);
      expect(result.redirectUrl).toBe('/fr/onboarding');
      expect(prismaMock.user.create).toHaveBeenCalledTimes(1);
      expect(prismaMock.onboardingProfile.upsert).toHaveBeenCalledTimes(1);
    });

    it('rejette l’inscription si l’email appartient à un utilisateur ayant déjà terminé son onboarding', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_existing',
        email: 'deja@inscrit.com',
        onboardingCompleted: true,
      } as any);

      await expect(
        processSignup({
          companyName: 'Societe Existante',
          fullName: 'User Existant',
          email: 'deja@inscrit.com',
          plan: 'STARTER',
          acceptedTerms: true,
        }),
      ).rejects.toThrow('Un compte avec cet email existe déjà');
    });

    it('n’ouvre aucune session pour un compte existant dont l’onboarding n’est pas terminé', async () => {
      // Sans ce refus, connaître l'email d'un compte en cours d'onboarding
      // suffisait pour recevoir ses cookies de session et en prendre le contrôle.
      const auth = await import('@/lib/server/auth');
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_victim',
        email: 'victime@agence.com',
        onboardingCompleted: false,
        onboardingStep: 3,
      } as any);

      await expect(
        processSignup({
          companyName: 'Attaquant',
          fullName: 'Attaquant',
          email: 'Victime@Agence.com',
          plan: 'STARTER',
          acceptedTerms: true,
        }),
      ).rejects.toThrow('Un compte avec cet email existe déjà');

      expect(prismaMock.user.update).not.toHaveBeenCalled();
      expect(prismaMock.user.create).not.toHaveBeenCalled();
      expect(prismaMock.onboardingProfile.upsert).not.toHaveBeenCalled();
      expect(auth.createAccessToken).not.toHaveBeenCalled();
      expect(auth.createRefreshToken).not.toHaveBeenCalled();
      expect(auth.setAuthCookies).not.toHaveBeenCalled();
    });

    it('refuse sans session quand une inscription simultanée a déjà créé le compte', async () => {
      const auth = await import('@/lib/server/auth');
      prismaMock.user.findUnique.mockResolvedValueOnce(null);
      prismaMock.user.create.mockRejectedValueOnce(
        Object.assign(new Error('Unique constraint failed on the fields: (`email`)'), {
          code: 'P2002',
        }),
      );

      await expect(
        processSignup({
          companyName: 'Course',
          fullName: 'Course',
          email: 'course@agence.com',
          plan: 'STARTER',
          acceptedTerms: true,
        }),
      ).rejects.toThrow('Un compte avec cet email existe déjà');

      expect(auth.setAuthCookies).not.toHaveBeenCalled();
    });
  });

  describe('Step 2 : Sécurisation du Mot de Passe & OTP (setOnboardingPassword)', () => {
    it('rejette les mots de passe trop courts (< 8 caractères)', async () => {
      await expect(setOnboardingPassword('Short1!', 'usr_1')).rejects.toThrow(
        'au moins 8 caractères',
      );
    });

    it('rejette les mots de passe sans minuscule', async () => {
      await expect(setOnboardingPassword('usr_1', 'UPPERCASE123!')).rejects.toThrow(
        'lettre minuscule',
      );
    });

    it('rejette les mots de passe sans majuscule', async () => {
      await expect(setOnboardingPassword('usr_1', 'lowercase123!')).rejects.toThrow(
        'lettre majuscule',
      );
    });

    it('rejette les mots de passe sans chiffre', async () => {
      await expect(setOnboardingPassword('usr_1', 'NoNumberSpecial!')).rejects.toThrow(
        'un chiffre',
      );
    });

    it('rejette les mots de passe sans caractère spécial', async () => {
      await expect(setOnboardingPassword('usr_1', 'StrongPassword123')).rejects.toThrow(
        'caractère spécial',
      );
    });

    it('valide un mot de passe conforme, génère un OTP 6 chiffres et passe à l’étape 2', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_1',
        email: 'test@syncrolum.com',
        name: 'Testeur Syncrolum',
      } as any);

      prismaMock.emailVerificationOtp.updateMany.mockResolvedValueOnce({ count: 1 } as any);
      prismaMock.emailVerificationOtp.create.mockResolvedValueOnce({ id: 'otp_1' } as any);
      prismaMock.user.update.mockResolvedValueOnce({ id: 'usr_1', onboardingStep: 2 } as any);

      const res = await setOnboardingPassword('usr_1', 'Syncrolum#2026!');

      expect(res.success).toBe(true);
      expect(res.step).toBe(2);
      expect(res.email).toBe('test@syncrolum.com');
      expect(prismaMock.emailVerificationOtp.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'test@syncrolum.com',
            codeHash: expect.any(String),
          }),
        }),
      );
      expect(prismaMock.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            onboardingStep: 2,
          }),
        }),
      );
    });
  });

  describe('Step 3 : Validation OTP (verifyEmailOtp)', () => {
    it('rejette les codes dont la taille est différente de 6 chiffres', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_1',
        email: 'test@syncrolum.com',
      } as any);

      await expect(verifyEmailOtp('usr_1', '123')).rejects.toThrow('6 chiffres');
    });

    it('incrémente les tentatives et échoue si le code est erroné', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_1',
        email: 'test@syncrolum.com',
      } as any);

      const validHash = crypto.createHash('sha256').update('654321').digest('hex');

      prismaMock.emailVerificationOtp.findFirst.mockResolvedValueOnce({
        id: 'otp_123',
        email: 'test@syncrolum.com',
        codeHash: validHash,
        attempts: 0,
        expiresAt: new Date(Date.now() + 600000),
      } as any);

      prismaMock.emailVerificationOtp.update.mockResolvedValueOnce({ id: 'otp_123' } as any);

      await expect(verifyEmailOtp('usr_1', '000000')).rejects.toThrow(
        'Code de vérification incorrect',
      );
      expect(prismaMock.emailVerificationOtp.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { attempts: { increment: 1 } },
        }),
      );
    });

    it('valide le code exact, marque emailVerifiedAt et passe à l’étape 3', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_1',
        email: 'test@syncrolum.com',
        onboardingStep: 2,
      } as any);

      const rawCode = '123456';
      const validHash = crypto.createHash('sha256').update(rawCode).digest('hex');

      prismaMock.emailVerificationOtp.findFirst.mockResolvedValueOnce({
        id: 'otp_123',
        email: 'test@syncrolum.com',
        codeHash: validHash,
        attempts: 1,
        expiresAt: new Date(Date.now() + 600000),
      } as any);

      prismaMock.emailVerificationOtp.update.mockResolvedValueOnce({ id: 'otp_123' } as any);
      prismaMock.user.update.mockResolvedValueOnce({ id: 'usr_1', onboardingStep: 3 } as any);

      const res = await verifyEmailOtp('usr_1', rawCode);

      expect(res.success).toBe(true);
      expect(res.step).toBe(3);
      expect(prismaMock.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            emailVerifiedAt: expect.any(Date),
            onboardingStep: 3,
          }),
        }),
      );
    });
  });

  describe('Étapes 3 à 9 : Enregistrement des Préférences (updateOnboardingStepData)', () => {
    it('met à jour l’adresse de facturation à l’étape 4', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_1',
        onboardingStep: 4,
      } as any);

      prismaMock.onboardingProfile.update.mockResolvedValueOnce({ id: 'prof_1' } as any);
      prismaMock.user.update.mockResolvedValueOnce({ id: 'usr_1', onboardingStep: 5 } as any);

      const res = await updateOnboardingStepData('usr_1', 4, {
        billingAddress: '15 Boulevard de la République',
        billingCountry: 'Côte d’Ivoire',
        billingCity: 'Abidjan',
        billingZip: '01 BP 1000',
      });

      expect(res.success).toBe(true);
      expect(res.step).toBe(5);
      expect(prismaMock.onboardingProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            billingAddress: '15 Boulevard de la République',
            billingCountry: 'Côte d’Ivoire',
          }),
        }),
      );
    });

    it('met à jour le secteur d’activité et sous-catégorie à l’étape 7', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_1',
        onboardingStep: 7,
      } as any);

      prismaMock.onboardingProfile.update.mockResolvedValueOnce({ id: 'prof_1' } as any);
      prismaMock.user.update.mockResolvedValueOnce({ id: 'usr_1', onboardingStep: 8 } as any);

      const res = await updateOnboardingStepData('usr_1', 7, {
        industryCategory: 'Coaching & Conseil',
        industrySubcategory: 'Business Coach',
      });

      expect(res.success).toBe(true);
      expect(res.step).toBe(8);
      expect(prismaMock.onboardingProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            industryCategory: 'Coaching & Conseil',
            industrySubcategory: 'Business Coach',
          }),
        }),
      );
    });
  });

  describe('Étape 10 : Finalisation Atomique & Provisioning Multi-tenant (completeOnboarding)', () => {
    it('provisionne une Agence et son Premier Sous-compte pour un type SAAS_ENTREPRENEUR', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_agent_1',
        email: 'patron@agence-growth.com',
        name: 'Patron Agence',
        onboardingCompleted: false,
        onboardingProfile: {
          id: 'prof_agent',
          companyName: 'Agence Growth Elite',
          usageType: 'SAAS_ENTREPRENEUR',
          plansToResell: true,
          billingAddress: 'Abidjan Plateau',
          billingCountry: 'Côte d’Ivoire',
          billingCity: 'Abidjan',
          industryCategory: 'Créatif & Digital',
          industrySubcategory: 'Agence Marketing Digital',
          selectedPlan: 'UNLIMITED',
        },
      } as any);

      // Mock $transaction
      const mockAgency = { id: 'agency_test_1', name: 'Agence Growth Elite' };
      const mockHqOrg = { id: 'org_hq_1', name: 'Agence Growth Elite - HQ' };
      const mockSubAccount = { id: 'org_sub_1', name: 'Agence Growth Elite' };

      const orgCreate = vi
        .fn()
        .mockResolvedValueOnce(mockHqOrg)
        .mockResolvedValueOnce(mockSubAccount);
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          agency: {
            create: vi.fn().mockResolvedValue(mockAgency),
          },
          organization: {
            create: orgCreate,
          },
          organizationMember: {
            create: vi.fn().mockResolvedValue({ id: 'mem_1' }),
          },
          onboardingProfile: {
            update: vi.fn().mockResolvedValue({ id: 'prof_agent' }),
          },
          user: {
            update: vi.fn().mockResolvedValue({ id: 'usr_agent_1', onboardingCompleted: true }),
          },
        };
        return callback(tx);
      });

      const res = await completeOnboarding('usr_agent_1', {
        existingPlatforms: ['Calendly', 'ActiveCampaign', 'HubSpot'],
      });

      expect(res.success).toBe(true);
      expect(res.organizationId).toBe('org_sub_1');
      expect(res.redirectUrl).toBe('/fr/agency/sub-accounts');
      // Le plan choisi (UNLIMITED = Unlimited / Growth) est posé sur
      // l'organisation principale ; le sous-compte en hérite via l'agence.
      expect(orgCreate.mock.calls[0]![0].data.plan).toBe('GROWTH');
      expect(orgCreate.mock.calls[1]![0].data.plan).toBeUndefined();
    });

    it('provisionne une Organisation directe pour un type BUSINESS_OWNER', async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({
        id: 'usr_biz_1',
        email: 'directeur@clinique.com',
        name: 'Dr. Martin',
        onboardingCompleted: false,
        onboardingProfile: {
          id: 'prof_biz',
          companyName: 'Clinique Pasteur',
          usageType: 'BUSINESS_OWNER',
          plansToResell: false,
          billingAddress: 'Dakar Fann',
          billingCountry: 'Sénégal',
          billingCity: 'Dakar',
          industryCategory: 'Santé & Bien-être',
          industrySubcategory: 'Clinique / Cabinet Médical',
          selectedPlan: 'STARTER',
        },
      } as any);

      const mockOrg = { id: 'org_direct_1', name: 'Clinique Pasteur' };
      const directOrgCreate = vi.fn().mockResolvedValue(mockOrg);

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = {
          organization: {
            create: directOrgCreate,
          },
          organizationMember: {
            create: vi.fn().mockResolvedValue({ id: 'mem_direct' }),
          },
          onboardingProfile: {
            update: vi.fn().mockResolvedValue({ id: 'prof_biz' }),
          },
          user: {
            update: vi.fn().mockResolvedValue({ id: 'usr_biz_1', onboardingCompleted: true }),
          },
        };
        return callback(tx);
      });

      const res = await completeOnboarding('usr_biz_1');

      expect(res.success).toBe(true);
      expect(res.organizationId).toBe('org_direct_1');
      expect(res.redirectUrl).toBe('/fr/app/dashboard');
      expect(directOrgCreate.mock.calls[0]![0].data.plan).toBe('STARTER');
    });
  });
});
