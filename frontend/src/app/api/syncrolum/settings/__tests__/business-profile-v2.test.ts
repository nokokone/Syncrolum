import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockCheckUserIsAdmin = vi.fn();
const mockIsUserAgencyAdmin = vi.fn();
const mockGetBusinessProfile = vi.fn();
const mockUpdateBusinessProfile = vi.fn();
const mockUpdateUnsubscribeContent = vi.fn();

// Mock helpers
vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: any[]) => mockRequireUserAndOrg(...args),
  jsonError: (
    codeOrStatus: string | number,
    statusOrMessage?: number | string,
    messageOrDetails?: any,
  ) => {
    const status =
      typeof codeOrStatus === 'number'
        ? codeOrStatus
        : typeof statusOrMessage === 'number'
          ? statusOrMessage
          : 400;
    const message =
      typeof codeOrStatus === 'number'
        ? typeof statusOrMessage === 'string'
          ? statusOrMessage
          : 'Error'
        : (messageOrDetails ?? codeOrStatus);
    return NextResponse.json({ error: message, details: messageOrDetails }, { status });
  },
}));

// Mock service
vi.mock('@/lib/server/settings/service', () => ({
  SettingsNotFoundError: class SettingsNotFoundError extends Error {
    readonly status = 404;
  },
  checkUserIsAdmin: (...args: any[]) => mockCheckUserIsAdmin(...args),
  isUserAgencyAdmin: (...args: any[]) => mockIsUserAgencyAdmin(...args),
  getBusinessProfile: (...args: any[]) => mockGetBusinessProfile(...args),
  updateBusinessProfile: (...args: any[]) => mockUpdateBusinessProfile(...args),
  updateUnsubscribeContent: (...args: any[]) => mockUpdateUnsubscribeContent(...args),
}));

describe('Business Profile V2 & Email Unsubscribe Compliance Test Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user-admin-1',
      organizationId: 'org-sub-1',
    });
    mockCheckUserIsAdmin.mockResolvedValue(true);
    mockIsUserAgencyAdmin.mockResolvedValue(false);
  });

  describe('GET /api/syncrolum/settings/business-profile', () => {
    it('returns 200 with profile, locationId and isAgencyAdmin', async () => {
      mockGetBusinessProfile.mockResolvedValue({
        id: 'org-sub-1',
        name: 'Syncrolum Sub',
        friendlyName: 'Mon Agence Sub',
        currency: 'XOF',
        registrationNumber: 'CI-ABJ-2024-B-001',
        isNotRegistered: false,
        operatingRegions: ['AFRICA', 'EUROPE'],
        generalSettings: {
          allowDuplicateOpportunity: false,
          mergeFacebookContactsByName: true,
          verifyEmailOnFirstSend: true,
          emailUnsubscribeCompliant: true,
          unsubscribeContent: 'Pour vous désabonner: /*unsubscribe*/',
        },
        dedupSettings: {
          allowDuplicateContact: false,
          primaryField: 'EMAIL',
          secondaryField: 'PHONE',
        },
      });
      mockIsUserAgencyAdmin.mockResolvedValue(true);

      const { GET } = await import('../business-profile/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.profile.locationId).toBe('org-sub-1');
      expect(json.profile.friendlyName).toBe('Mon Agence Sub');
      expect(json.profile.registrationNumber).toBe('CI-ABJ-2024-B-001');
      expect(json.isAgencyAdmin).toBe(true);
    });

    it('returns 404 when organization does not exist', async () => {
      mockGetBusinessProfile.mockResolvedValue(null);

      const { GET } = await import('../business-profile/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile');
      const res = await GET(req);

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/syncrolum/settings/business-profile', () => {
    it('updates general info, registration and regions', async () => {
      mockUpdateBusinessProfile.mockImplementation((orgId, data) =>
        Promise.resolve({ id: orgId, ...data }),
      );

      const { PATCH } = await import('../business-profile/route');
      const payload = {
        friendlyName: 'Syncrolum Pro',
        legalName: 'Syncrolum SARL',
        currency: 'EUR',
        registrationNumber: 'CI-ABJ-2026-B-999',
        isNotRegistered: false,
        operatingRegions: ['AFRICA', 'EUROPE', 'USA_CANADA'],
      };

      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockUpdateBusinessProfile).toHaveBeenCalledWith(
        'org-sub-1',
        expect.objectContaining({
          friendlyName: 'Syncrolum Pro',
          operatingRegions: ['AFRICA', 'EUROPE', 'USA_CANADA'],
        }),
      );
    });

    it('updates general settings (7 checkboxes) and deduplication preferences', async () => {
      mockUpdateBusinessProfile.mockImplementation((orgId, data) =>
        Promise.resolve({ id: orgId, ...data }),
      );

      const { PATCH } = await import('../business-profile/route');
      const payload = {
        generalSettings: {
          allowDuplicateOpportunity: true,
          mergeFacebookContactsByName: false,
          disableContactTimezone: true,
          botDetectionEnabled: true,
          markEmailsInvalidOnHardBounce: true,
          gatherIntelligenceUnknownPhones: true,
          verifyEmailOnFirstSend: true,
          emailUnsubscribeCompliant: true,
          unsubscribeContent: 'Se désabonner: /*unsubscribe*/',
        },
        dedupSettings: {
          allowDuplicateContact: false,
          primaryField: 'EMAIL',
          secondaryField: 'PHONE',
        },
      };

      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockUpdateBusinessProfile).toHaveBeenCalledWith(
        'org-sub-1',
        expect.objectContaining({
          generalSettings: expect.objectContaining({
            verifyEmailOnFirstSend: true,
            botDetectionEnabled: true,
          }),
          dedupSettings: expect.objectContaining({
            primaryField: 'EMAIL',
          }),
        }),
      );
    });

    it('forbids non-admin users from updating business profile with 403', async () => {
      mockCheckUserIsAdmin.mockResolvedValue(false);

      const { PATCH } = await import('../business-profile/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/settings/business-profile', {
        method: 'PATCH',
        body: JSON.stringify({ friendlyName: 'Nouveau Nom' }),
      });

      const res = await PATCH(req);
      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /api/syncrolum/settings/business-profile/unsubscribe', () => {
    it('rejects payload when /*unsubscribe*/ tag is missing', async () => {
      const { PATCH } = await import('../business-profile/unsubscribe/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/business-profile/unsubscribe',
        {
          method: 'PATCH',
          body: JSON.stringify({
            content: 'Cliquez ici pour ne plus recevoir nos emails.',
            applyToAllSubAccounts: false,
          }),
        },
      );

      const res = await PATCH(req);
      expect(res.status).toBe(400);
      expect(mockUpdateUnsubscribeContent).not.toHaveBeenCalled();
    });

    it('saves valid unsubscribe content for single sub-account', async () => {
      mockUpdateUnsubscribeContent.mockResolvedValue({
        success: true,
        count: 1,
        content: 'Pour vous désabonner: /*unsubscribe*/, {{businessName}}',
        appliedToAll: false,
      });

      const { PATCH } = await import('../business-profile/unsubscribe/route');
      const content = 'Pour vous désabonner: /*unsubscribe*/, {{businessName}}';
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/business-profile/unsubscribe',
        {
          method: 'PATCH',
          body: JSON.stringify({
            content,
            applyToAllSubAccounts: false,
          }),
        },
      );

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.appliedToAll).toBe(false);
      expect(mockUpdateUnsubscribeContent).toHaveBeenCalledWith(
        'org-sub-1',
        'user-admin-1',
        content,
        false,
      );
    });

    it('propagates unsubscribe content to all sub-accounts when authorized', async () => {
      mockUpdateUnsubscribeContent.mockResolvedValue({
        success: true,
        count: 5,
        content: 'Mentions légales: /*unsubscribe*/',
        appliedToAll: true,
      });

      const { PATCH } = await import('../business-profile/unsubscribe/route');
      const content = 'Mentions légales: /*unsubscribe*/';
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/business-profile/unsubscribe',
        {
          method: 'PATCH',
          body: JSON.stringify({
            content,
            applyToAllSubAccounts: true,
          }),
        },
      );

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.count).toBe(5);
      expect(json.appliedToAll).toBe(true);
      expect(mockUpdateUnsubscribeContent).toHaveBeenCalledWith(
        'org-sub-1',
        'user-admin-1',
        content,
        true,
      );
    });

    it('returns 403 when user is not authorized to propagate to all sub-accounts', async () => {
      mockUpdateUnsubscribeContent.mockRejectedValue(
        new Error(
          'Action réservée aux administrateurs agence pour propager à tous les sous-comptes',
        ),
      );

      const { PATCH } = await import('../business-profile/unsubscribe/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/settings/business-profile/unsubscribe',
        {
          method: 'PATCH',
          body: JSON.stringify({
            content: 'Mentions légales: /*unsubscribe*/',
            applyToAllSubAccounts: true,
          }),
        },
      );

      const res = await PATCH(req);
      expect(res.status).toBe(403);
    });
  });
});
