/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars -- test file : les helpers agrégés listent tous les handlers du module, certains sont référencés dans d'autres tests du même fichier. */
import { mockNextCookies } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

mockNextCookies();

vi.mock('@/lib/server/middleware', () => ({
  requireAuth: vi.fn(),
}));

vi.mock('@/lib/server/agency/auth', () => ({
  requireAgencyAccess: vi.fn(),
}));

vi.mock('@/lib/server/marketplace/service', () => ({
  getMarketplaceAppsList: vi.fn(),
  getMarketplaceAppBySlug: vi.fn(),
  installMarketplaceApp: vi.fn(),
  uninstallMarketplaceApp: vi.fn(),
  getAgencyServiceOffers: vi.fn(),
  createServiceOrderRequest: vi.fn(),
  getTemplateLibraryItems: vi.fn(),
  createTemplateLibraryItem: vi.fn(),
  getPartnerProfiles: vi.fn(),
  createPartnerJobRequest: vi.fn(),
  getIdeaBoardsAndPosts: vi.fn(),
  createIdeaPost: vi.fn(),
  toggleIdeaVote: vi.fn(),
}));

import { requireAuth } from '@/lib/server/middleware';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getMarketplaceAppsList,
  getMarketplaceAppBySlug,
  installMarketplaceApp,
  uninstallMarketplaceApp,
  getAgencyServiceOffers,
  createServiceOrderRequest,
  getTemplateLibraryItems,
  createTemplateLibraryItem,
  getPartnerProfiles,
  createPartnerJobRequest,
  getIdeaBoardsAndPosts,
  createIdeaPost,
  toggleIdeaVote,
} from '@/lib/server/marketplace/service';

import { GET as appsGET } from '../apps/route';
import { GET as appDetailGET } from '../apps/[slug]/route';
import { POST as appInstallPOST, DELETE as appInstallDELETE } from '../apps/[slug]/install/route';

import { GET as servicesGET, POST as servicesPOST } from '../../agency/marketplace/services/route';
import { GET as templatesGET, POST as templatesPOST } from '../../agency/templates/route';
import { GET as partnersGET, POST as partnersPOST } from '../../agency/partners/route';
import { GET as ideasGET, POST as ideasPOST } from '../../ideas/route';
import { POST as votePOST } from '../../ideas/[id]/vote/route';

const mockRequireAuth = vi.mocked(requireAuth);
const mockRequireAgencyAccess = vi.mocked(requireAgencyAccess);

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAuth.mockResolvedValue({
    user: { sub: 'usr_test_123', email: 'test@example.com' },
  } as any);
  mockRequireAgencyAccess.mockResolvedValue({
    userId: 'usr_test_123',
    agencyId: 'agency_test_456',
    agency: { id: 'agency_test_456' } as any,
    isOwner: true,
  });
});

describe('Marketplace Ecosystem API Routes', () => {
  describe('1. GET /api/syncrolum/marketplace/apps', () => {
    it('renvoie la liste paginée des applications', async () => {
      vi.mocked(getMarketplaceAppsList).mockResolvedValueOnce({
        apps: [{ id: 'app_1', name: 'WalletPush' }] as any,
        pagination: { total: 1, page: 1, limit: 12, totalPages: 1 },
        counts: { total: 1, installed: 0 },
        categories: [],
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/marketplace/apps');
      const res = await appsGET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.apps).toHaveLength(1);
    });
  });

  describe('2. POST /api/syncrolum/marketplace/apps/[slug]/install', () => {
    it('installe l’application demandée', async () => {
      vi.mocked(installMarketplaceApp).mockResolvedValueOnce({
        id: 'inst_1',
        appId: 'app_1',
        status: 'ACTIVE',
      } as any);

      const req = new NextRequest(
        'http://localhost:3000/api/syncrolum/marketplace/apps/walletpush/install',
        {
          method: 'POST',
          body: JSON.stringify({}),
        },
      );

      const res = await appInstallPOST(req, { params: Promise.resolve({ slug: 'walletpush' }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });
  });

  describe('3. GET /api/syncrolum/agency/marketplace/services', () => {
    it('renvoie les offres de services agence', async () => {
      vi.mocked(getAgencyServiceOffers).mockResolvedValueOnce({
        setupServices: [{ id: 'srv_1' }] as any,
        whiteLabelMobile: [],
        aiAgentsPlatform: [],
        allOffers: [{ id: 'srv_1' }] as any,
      });

      const req = new NextRequest(
        'http://localhost:3000/api/syncrolum/agency/marketplace/services',
      );
      const res = await servicesGET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.setupServices).toHaveLength(1);
    });
  });

  describe('4. POST /api/syncrolum/agency/templates', () => {
    it('crée un modèle dans la bibliothèque', async () => {
      vi.mocked(createTemplateLibraryItem).mockResolvedValueOnce({
        id: 'tpl_1',
        title: 'Nouveau Tunnel',
        status: 'PUBLISHED',
      } as any);

      const req = new NextRequest('http://localhost:3000/api/syncrolum/agency/templates', {
        method: 'POST',
        body: JSON.stringify({
          assetType: 'FUNNEL',
          title: 'Nouveau Tunnel',
          category: 'Coaching',
        }),
      });

      const res = await templatesPOST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });
  });

  describe('5. POST /api/syncrolum/ideas/[id]/vote', () => {
    it('bascule le vote sur une suggestion', async () => {
      vi.mocked(toggleIdeaVote).mockResolvedValueOnce({
        voted: true,
        votesCount: 42,
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/ideas/post_123/vote', {
        method: 'POST',
        // Fix E-03c : verifyCsrf laisse passer les requêtes same-origin, donc
        // on ajoute l'en-tête `sec-fetch-site: same-origin` pour ce test
        // unitaire au lieu de simuler le double-submit complet.
        headers: { 'sec-fetch-site': 'same-origin' },
      });

      const res = await votePOST(req, { params: Promise.resolve({ id: 'post_123' }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.voted).toBe(true);
      expect(json.votesCount).toBe(42);
    });
  });
});
