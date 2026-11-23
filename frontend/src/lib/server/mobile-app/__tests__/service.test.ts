import { prismaMock } from '@/test-utils/prisma-mock';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getAgencyMobileAppConfig,
  updateAgencyMobileAppConfig,
  getWhiteLabelAppDraft,
  updateWhiteLabelAppDraft,
  getSubAccountMobileAppInfo,
  updateSubAccountMobileSettings,
  sendMobileAppInvitations,
  DEFAULT_MOBILE_URLS,
} from '@/lib/server/mobile-app/service';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Mobile App Service — Business Logic', () => {
  const agencyId = 'agency_test_123';
  const orgId = 'org_test_456';

  describe('1. Agency Mobile App Config', () => {
    it('renvoie la configuration existante ou la crée par défaut avec GENERIC', async () => {
      prismaMock.agencyMobileAppConfig.findUnique.mockResolvedValueOnce(null);
      prismaMock.agencyMobileAppConfig.create.mockResolvedValueOnce({
        id: 'cfg_1',
        agencyId,
        showDownloadLinkToClients: true,
        appType: 'GENERIC',
        customIosUrl: null,
        customAndroidUrl: null,
        builderStatus: 'NOT_STARTED',
        builderCurrentStep: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);
      prismaMock.whiteLabelAppDraft.findUnique.mockResolvedValueOnce(null);

      const result = await getAgencyMobileAppConfig(agencyId);
      expect(result.config.appType).toBe('GENERIC');
      expect(result.config.showDownloadLinkToClients).toBe(true);
      expect(result.config.builderStatus).toBe('NOT_STARTED');
      expect(prismaMock.agencyMobileAppConfig.create).toHaveBeenCalledTimes(1);
    });

    it('met à jour la visibilité et le type d’application (CUSTOM_BRAND)', async () => {
      prismaMock.agencyMobileAppConfig.findUnique.mockResolvedValueOnce({
        id: 'cfg_1',
        agencyId,
        showDownloadLinkToClients: true,
        appType: 'GENERIC',
      } as any);
      prismaMock.whiteLabelAppDraft.findUnique.mockResolvedValueOnce(null);

      prismaMock.agencyMobileAppConfig.update.mockResolvedValueOnce({
        id: 'cfg_1',
        agencyId,
        showDownloadLinkToClients: false,
        appType: 'CUSTOM_BRAND',
        customIosUrl: 'https://apps.apple.com/custom',
        customAndroidUrl: 'https://play.google.com/custom',
      } as any);

      const result = await updateAgencyMobileAppConfig(agencyId, {
        showDownloadLinkToClients: false,
        appType: 'CUSTOM_BRAND',
        customIosUrl: 'https://apps.apple.com/custom',
        customAndroidUrl: 'https://play.google.com/custom',
      });

      expect(result.config.showDownloadLinkToClients).toBe(false);
      expect(result.config.appType).toBe('CUSTOM_BRAND');
      expect(result.config.customIosUrl).toBe('https://apps.apple.com/custom');
    });
  });

  describe('2. White Label App Draft & Builder', () => {
    it('initialise un brouillon avec 6 onglets natifs et statut PENDING', async () => {
      prismaMock.whiteLabelAppDraft.findUnique.mockResolvedValueOnce(null);
      prismaMock.whiteLabelAppDraft.create.mockResolvedValueOnce({
        id: 'draft_1',
        agencyId,
        appName: 'Mon Application',
        primaryColor: '#0D9488',
        selectedPlan: 'QUARTERLY',
        paymentStatus: 'PENDING',
        menuOrder: [
          { id: 'conversations', label: 'Conversations', enabled: true },
          { id: 'contacts', label: 'Contacts', enabled: true },
          { id: 'opportunities', label: 'Opportunités', enabled: true },
          { id: 'calendars', label: 'Rendez-vous', enabled: true },
          { id: 'reputation', label: 'Avis & Réputation', enabled: true },
          { id: 'invoices', label: 'Factures', enabled: true },
        ],
      } as any);

      const draft = await getWhiteLabelAppDraft(agencyId);
      expect(draft.appName).toBe('Mon Application');
      expect(draft.selectedPlan).toBe('QUARTERLY');
      expect(draft.menuOrder).toHaveLength(6);
    });

    it('met à jour les paramètres de marque et passe le statut en SUBMITTED lors de l’envoi', async () => {
      // getWhiteLabelAppDraft + getAgencyMobileAppConfig calls
      prismaMock.whiteLabelAppDraft.findUnique.mockResolvedValue({
        id: 'draft_1',
        agencyId,
        appName: 'Mon Application',
      } as any);
      prismaMock.agencyMobileAppConfig.findUnique.mockResolvedValue({
        id: 'cfg_1',
        agencyId,
        builderStatus: 'IN_PROGRESS',
      } as any);

      prismaMock.whiteLabelAppDraft.update.mockResolvedValueOnce({
        id: 'draft_1',
        agencyId,
        appName: 'Acme Mobile CRM',
        primaryColor: '#059669',
        submittedAt: new Date(),
      } as any);

      prismaMock.agencyMobileAppConfig.update.mockResolvedValueOnce({
        id: 'cfg_1',
        agencyId,
        builderStatus: 'SUBMITTED',
        builderCurrentStep: 4,
      } as any);

      const result = await updateWhiteLabelAppDraft(agencyId, {
        appName: 'Acme Mobile CRM',
        primaryColor: '#059669',
        currentStep: 4,
        submit: true,
      });

      expect(result.draft.appName).toBe('Acme Mobile CRM');
      expect(result.config.builderStatus).toBe('SUBMITTED');
    });
  });

  describe('3. Sub-Account Mobile App Info Resolution', () => {
    it('résout correctement les URLs génériques LeadConnector par défaut', async () => {
      prismaMock.organization.findUnique.mockResolvedValueOnce({
        id: orgId,
        name: 'Client Alpha',
        agency: {
          id: agencyId,
          name: 'Agence Mère',
          mobileAppConfig: {
            showDownloadLinkToClients: true,
            appType: 'GENERIC',
          },
          whiteLabelDraft: null,
        },
      } as any);

      prismaMock.subAccountMobileSettings.findUnique.mockResolvedValueOnce({
        id: 'sub_sett_1',
        organizationId: orgId,
        autoInviteNewUsers: false,
      } as any);

      prismaMock.organizationMember.findMany.mockResolvedValueOnce([]);
      prismaMock.mobileAppInvitation.findMany.mockResolvedValueOnce([]);

      const info = await getSubAccountMobileAppInfo(orgId);
      expect(info.showDownloadLink).toBe(true);
      expect(info.appType).toBe('GENERIC');
      expect(info.appName).toBe(DEFAULT_MOBILE_URLS.GENERIC.name);
      expect(info.iosUrl).toBe(DEFAULT_MOBILE_URLS.GENERIC.ios);
      expect(info.androidUrl).toBe(DEFAULT_MOBILE_URLS.GENERIC.android);
    });

    it('résout correctement la marque personnalisée White Label', async () => {
      prismaMock.organization.findUnique.mockResolvedValueOnce({
        id: orgId,
        name: 'Client Beta',
        agency: {
          id: agencyId,
          name: 'Agence Mère',
          mobileAppConfig: {
            showDownloadLinkToClients: true,
            appType: 'CUSTOM_BRAND',
            customIosUrl: 'https://apps.apple.com/app/acme-crm/id999',
            customAndroidUrl: 'https://play.google.com/store/apps/details?id=com.acme.crm',
          },
          whiteLabelDraft: {
            appName: 'Acme CRM Mobile',
            primaryColor: '#059669',
            iconLightUrl: 'https://acme.com/icon.png',
          },
        },
      } as any);

      prismaMock.subAccountMobileSettings.findUnique.mockResolvedValueOnce({
        id: 'sub_sett_2',
        organizationId: orgId,
        autoInviteNewUsers: true,
      } as any);

      prismaMock.organizationMember.findMany.mockResolvedValueOnce([]);
      prismaMock.mobileAppInvitation.findMany.mockResolvedValueOnce([]);

      const info = await getSubAccountMobileAppInfo(orgId);
      expect(info.appType).toBe('CUSTOM_BRAND');
      expect(info.appName).toBe('Acme CRM Mobile');
      expect(info.primaryColor).toBe('#059669');
      expect(info.iosUrl).toBe('https://apps.apple.com/app/acme-crm/id999');
      expect(info.autoInviteNewUsers).toBe(true);
    });

    it('lève une erreur si l’organisation est introuvable', async () => {
      prismaMock.organization.findUnique.mockResolvedValueOnce(null);
      await expect(getSubAccountMobileAppInfo('invalid_org')).rejects.toThrow(
        'Organisation introuvable',
      );
    });
  });

  describe('4. Sub-Account Mobile Settings', () => {
    it('met à jour autoInviteNewUsers via upsert', async () => {
      prismaMock.subAccountMobileSettings.upsert.mockResolvedValueOnce({
        id: 'sub_sett_1',
        organizationId: orgId,
        autoInviteNewUsers: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const updated = await updateSubAccountMobileSettings(orgId, true);
      expect(updated.autoInviteNewUsers).toBe(true);
      expect(prismaMock.subAccountMobileSettings.upsert).toHaveBeenCalledWith({
        where: { organizationId: orgId },
        create: { organizationId: orgId, autoInviteNewUsers: true },
        update: { autoInviteNewUsers: true },
      });
    });
  });

  describe('5. Mobile App Invitations', () => {
    it('lève une erreur si aucun membre sélectionné', async () => {
      await expect(sendMobileAppInvitations(orgId, [])).rejects.toThrow(
        'Veuillez sélectionner au moins un membre',
      );
    });

    it('enregistre les invitations en base pour les membres valides', async () => {
      const memberId = 'mem_123';
      prismaMock.organizationMember.findMany.mockResolvedValueOnce([
        {
          id: memberId,
          organizationId: orgId,
          user: {
            id: 'user_1',
            name: 'Alice Martin',
            email: 'alice@example.com',
            phone: '+33612345678',
          },
        },
      ] as any);

      // getSubAccountMobileAppInfo mock calls
      prismaMock.organization.findUnique.mockResolvedValueOnce({
        id: orgId,
        agency: {
          mobileAppConfig: { showDownloadLinkToClients: true, appType: 'GENERIC' },
        },
      } as any);
      prismaMock.subAccountMobileSettings.findUnique.mockResolvedValueOnce({
        organizationId: orgId,
        autoInviteNewUsers: false,
      } as any);
      prismaMock.organizationMember.findMany.mockResolvedValueOnce([]);
      prismaMock.mobileAppInvitation.findMany.mockResolvedValueOnce([]);

      prismaMock.mobileAppInvitation.create.mockResolvedValueOnce({
        id: 'inv_1',
        organizationId: orgId,
        memberId,
        email: 'alice@example.com',
        phone: '+33612345678',
        appTypeUsed: 'GENERIC',
        status: 'SENT',
        sentAt: new Date(),
      } as any);

      const result = await sendMobileAppInvitations(orgId, [memberId]);
      expect(result.success).toBe(true);
      expect(result.sentCount).toBe(1);
      expect(prismaMock.mobileAppInvitation.create).toHaveBeenCalledTimes(1);
    });
  });
});
