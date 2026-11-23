import { mockNextCookies } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

mockNextCookies();

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: vi.fn(),
}));

vi.mock('@/lib/server/mobile-app/service', () => ({
  getSubAccountMobileAppInfo: vi.fn(),
  updateSubAccountMobileSettings: vi.fn(),
  sendMobileAppInvitations: vi.fn(),
}));

import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import {
  getSubAccountMobileAppInfo,
  updateSubAccountMobileSettings,
  sendMobileAppInvitations,
} from '@/lib/server/mobile-app/service';

import {
  GET as subAccountMobileGET,
  PATCH as subAccountMobilePATCH,
} from '../route';
import { POST as invitePOST } from '../invite/route';

const mockRequireUserAndOrg = vi.mocked(requireUserAndOrg);
const mockGetInfo = vi.mocked(getSubAccountMobileAppInfo);
const mockUpdateSettings = vi.mocked(updateSubAccountMobileSettings);
const mockSendInvitations = vi.mocked(sendMobileAppInvitations);

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireUserAndOrg.mockResolvedValue({
    userId: 'usr_sub_123',
    organizationId: 'org_test_456',
  });
});

describe('Sub-Account Mobile App API Routes', () => {
  describe('1. GET /api/syncrolum/app/mobile-app', () => {
    it('renvoie les détails de marque, liens et membres du sous-compte', async () => {
      mockGetInfo.mockResolvedValueOnce({
        showDownloadLink: true,
        appType: 'GENERIC',
        appName: 'LeadConnector',
        iosUrl: 'https://apps.apple.com/app/leadconnector',
        androidUrl: 'https://play.google.com/store/apps/leadconnector',
        primaryColor: '#0D9488',
        iconUrl: null,
        autoInviteNewUsers: false,
        members: [
          {
            memberId: 'mem_1',
            userId: 'usr_1',
            name: 'Jean Dupont',
            email: 'jean@example.com',
            phone: null,
            role: 'MEMBER',
          },
        ],
        invitations: [],
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/app/mobile-app');
      const res = await subAccountMobileGET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.appName).toBe('LeadConnector');
      expect(json.members).toHaveLength(1);
      expect(mockGetInfo).toHaveBeenCalledWith('org_test_456');
    });

    it('bloque l’accès sans authentification (401/403)', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce(
        NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
      );

      const req = new NextRequest('http://localhost:3000/api/syncrolum/app/mobile-app');
      const res = await subAccountMobileGET(req);
      expect(res.status).toBe(401);
    });
  });

  describe('2. PATCH /api/syncrolum/app/mobile-app', () => {
    it('met à jour le paramètre autoInviteNewUsers', async () => {
      mockUpdateSettings.mockResolvedValueOnce({
        id: 'sett_1',
        organizationId: 'org_test_456',
        autoInviteNewUsers: true,
      } as any);

      const req = new NextRequest('http://localhost:3000/api/syncrolum/app/mobile-app', {
        method: 'PATCH',
        body: JSON.stringify({ autoInviteNewUsers: true }),
      });

      const res = await subAccountMobilePATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockUpdateSettings).toHaveBeenCalledWith('org_test_456', true);
    });

    it('rejette les requêtes avec types invalides', async () => {
      const req = new NextRequest('http://localhost:3000/api/syncrolum/app/mobile-app', {
        method: 'PATCH',
        body: JSON.stringify({ autoInviteNewUsers: 'not-a-boolean' }),
      });

      const res = await subAccountMobilePATCH(req);
      expect(res.status).toBe(400);
    });
  });

  describe('3. POST /api/syncrolum/app/mobile-app/invite', () => {
    it('envoie des invitations aux membres sélectionnés', async () => {
      mockSendInvitations.mockResolvedValueOnce({
        success: true,
        sentCount: 2,
        invitations: [
          { id: 'inv_1', email: 'user1@example.com' } as any,
          { id: 'inv_2', email: 'user2@example.com' } as any,
        ],
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/app/mobile-app/invite', {
        method: 'POST',
        body: JSON.stringify({
          memberIds: ['mem_1', 'mem_2'],
        }),
      });

      const res = await invitePOST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.sentCount).toBe(2);
      expect(mockSendInvitations).toHaveBeenCalledWith('org_test_456', ['mem_1', 'mem_2']);
    });

    it('refuse une liste vide de membres (400)', async () => {
      const req = new NextRequest('http://localhost:3000/api/syncrolum/app/mobile-app/invite', {
        method: 'POST',
        body: JSON.stringify({
          memberIds: [],
        }),
      });

      const res = await invitePOST(req);
      expect(res.status).toBe(400);
    });
  });
});
