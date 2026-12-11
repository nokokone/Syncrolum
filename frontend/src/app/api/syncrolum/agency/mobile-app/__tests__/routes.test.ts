import { mockNextCookies } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

mockNextCookies();

vi.mock('@/lib/server/agency/auth', () => ({
  requireAgencyAccess: vi.fn(),
}));

vi.mock('@/lib/server/mobile-app/service', () => ({
  getAgencyMobileAppConfig: vi.fn(),
  updateAgencyMobileAppConfig: vi.fn(),
  getWhiteLabelAppDraft: vi.fn(),
  updateWhiteLabelAppDraft: vi.fn(),
}));

import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getAgencyMobileAppConfig,
  updateAgencyMobileAppConfig,
  getWhiteLabelAppDraft,
  updateWhiteLabelAppDraft,
} from '@/lib/server/mobile-app/service';

import { GET as configGET, PATCH as configPATCH } from '../config/route';
import { GET as builderGET, PATCH as builderPATCH } from '../builder/route';

const mockRequireAgencyAccess = vi.mocked(requireAgencyAccess);
const mockGetConfig = vi.mocked(getAgencyMobileAppConfig);
const mockUpdateConfig = vi.mocked(updateAgencyMobileAppConfig);
const mockGetDraft = vi.mocked(getWhiteLabelAppDraft);
const mockUpdateDraft = vi.mocked(updateWhiteLabelAppDraft);

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAgencyAccess.mockResolvedValue({
    userId: 'usr_agency_123',
    agencyId: 'agency_test_456',
    agency: { id: 'agency_test_456', name: 'Mon Agence' } as any,
    isOwner: true,
  });
});

describe('Agency Mobile App API Routes', () => {
  describe('1. GET /api/syncrolum/agency/mobile-app/config', () => {
    it('renvoie la configuration mobile de l’agence', async () => {
      mockGetConfig.mockResolvedValueOnce({
        config: {
          id: 'cfg_1',
          agencyId: 'agency_test_456',
          showDownloadLinkToClients: true,
          appType: 'GENERIC',
        } as any,
        draft: null,
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/mobile-app/config');
      const res = await configGET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.config.appType).toBe('GENERIC');
      expect(mockGetConfig).toHaveBeenCalledWith('agency_test_456');
    });

    it('bloque l’accès si non authentifié en mode agence (403/401)', async () => {
      mockRequireAgencyAccess.mockResolvedValueOnce(
        NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 }),
      );

      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/mobile-app/config');
      const res = await configGET(req);
      expect(res.status).toBe(403);
    });
  });

  describe('2. PATCH /api/syncrolum/agency/mobile-app/config', () => {
    it('met à jour les préférences de diffusion', async () => {
      mockUpdateConfig.mockResolvedValueOnce({
        config: {
          id: 'cfg_1',
          agencyId: 'agency_test_456',
          showDownloadLinkToClients: false,
          appType: 'CUSTOM_BRAND',
        } as any,
        draft: null,
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/mobile-app/config', {
        method: 'PATCH',
        body: JSON.stringify({
          showDownloadLinkToClients: false,
          appType: 'CUSTOM_BRAND',
        }),
      });

      const res = await configPATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockUpdateConfig).toHaveBeenCalledWith('agency_test_456', {
        showDownloadLinkToClients: false,
        appType: 'CUSTOM_BRAND',
      });
    });

    it('rejette les payloads invalides (ex: appType inconnu)', async () => {
      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/mobile-app/config', {
        method: 'PATCH',
        body: JSON.stringify({
          appType: 'INVALID_TYPE',
        }),
      });

      const res = await configPATCH(req);
      expect(res.status).toBe(400);
    });
  });

  describe('3. GET /api/syncrolum/agency/mobile-app/builder', () => {
    it('renvoie le brouillon et la configuration de l’application', async () => {
      mockGetDraft.mockResolvedValueOnce({
        id: 'draft_1',
        agencyId: 'agency_test_456',
        appName: 'Acme Mobile',
      } as any);
      mockGetConfig.mockResolvedValueOnce({
        config: { id: 'cfg_1', builderCurrentStep: 2 } as any,
        draft: null,
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/mobile-app/builder');
      const res = await builderGET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.draft.appName).toBe('Acme Mobile');
      expect(json.config.builderCurrentStep).toBe(2);
    });
  });

  describe('4. PATCH /api/syncrolum/agency/mobile-app/builder', () => {
    it('sauvegarde les modifications apportées au brouillon', async () => {
      mockUpdateDraft.mockResolvedValueOnce({
        draft: { id: 'draft_1', appName: 'Nouveau Nom' } as any,
        config: { id: 'cfg_1', builderStatus: 'IN_PROGRESS' } as any,
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/mobile-app/builder', {
        method: 'PATCH',
        body: JSON.stringify({
          appName: 'Nouveau Nom',
          primaryColor: '#059669',
          currentStep: 2,
        }),
      });

      const res = await builderPATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockUpdateDraft).toHaveBeenCalledWith(
        'agency_test_456',
        expect.objectContaining({
          appName: 'Nouveau Nom',
          primaryColor: '#059669',
          currentStep: 2,
        }),
      );
    });
  });
});
