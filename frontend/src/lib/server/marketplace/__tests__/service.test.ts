import { prismaMock } from '@/test-utils/prisma-mock';
import { describe, it, expect, vi, beforeEach } from 'vitest';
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

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Marketplace Ecosystem Service — Business Logic', () => {
  const agencyId = 'agency_test_123';
  const orgId = 'org_test_456';
  const userId = 'usr_test_789';

  describe('1. Marketplace Apps — Catalog, Filtering & Multi-tenant Installation', () => {
    it('liste les applications avec filtrage par catégorie et recherche', async () => {
      prismaMock.installedMarketplaceApp.findMany.mockResolvedValueOnce([
        { appId: 'app_1' } as any,
      ]);

      prismaMock.marketplaceApp.findMany.mockResolvedValueOnce([
        {
          id: 'app_1',
          slug: 'walletpush',
          name: 'WalletPush',
          category: 'MARKETING_AUTOMATION',
          rating: 4.9,
          reviewsCount: 120,
        } as any,
      ]);
      prismaMock.marketplaceApp.count.mockResolvedValueOnce(1); // total for query
      prismaMock.marketplaceApp.count.mockResolvedValueOnce(8); // total active
      (prismaMock.marketplaceApp.groupBy as any).mockResolvedValueOnce([
        { category: 'MARKETING_AUTOMATION', _count: { id: 1 } } as any,
      ]);

      const result = await getMarketplaceAppsList({
        category: 'MARKETING_AUTOMATION',
        search: 'wallet',
        agencyId,
      });

      expect(result.apps).toHaveLength(1);
      expect(result.apps[0]?.slug).toBe('walletpush');
      expect(result.apps[0]?.isInstalled).toBe(true);
      expect(result.counts.total).toBe(8);
      expect(result.counts.installed).toBe(1);
    });

    it('installe une application pour un sous-compte avec isolation organisationnelle', async () => {
      prismaMock.marketplaceApp.findUnique.mockResolvedValueOnce({
        id: 'app_2',
        slug: 'wasender-pro',
        name: 'WaSender Pro',
        distributionType: 'AGENCY_AND_SUBACCOUNT',
      } as any);

      prismaMock.installedMarketplaceApp.findFirst.mockResolvedValueOnce(null);
      prismaMock.installedMarketplaceApp.create.mockResolvedValueOnce({
        id: 'inst_1',
        appId: 'app_2',
        agencyId: null,
        organizationId: orgId,
        installedByUserId: userId,
        status: 'ACTIVE',
      } as any);

      const installation = await installMarketplaceApp('wasender-pro', {
        organizationId: orgId,
        userId,
      });

      expect(installation.appId).toBe('app_2');
      expect(installation.organizationId).toBe(orgId);
      expect(installation.status).toBe('ACTIVE');
      expect(prismaMock.installedMarketplaceApp.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          appId: 'app_2',
          organizationId: orgId,
          installedByUserId: userId,
          status: 'ACTIVE',
        }),
      });
    });

    it('bloque l’installation sur un sous-compte si l’app est AGENCY_ONLY', async () => {
      prismaMock.marketplaceApp.findUnique.mockResolvedValueOnce({
        id: 'app_agency',
        slug: 'agency-exclusive',
        distributionType: 'AGENCY_ONLY',
      } as any);

      await expect(
        installMarketplaceApp('agency-exclusive', {
          organizationId: orgId,
          userId,
        }),
      ).rejects.toThrow('exclusivement réservée aux comptes Agence');
    });

    it('désinstalle proprement une application', async () => {
      prismaMock.marketplaceApp.findUnique.mockResolvedValueOnce({
        id: 'app_1',
        slug: 'walletpush',
      } as any);

      prismaMock.installedMarketplaceApp.findFirst.mockResolvedValueOnce({
        id: 'inst_1',
        appId: 'app_1',
        agencyId,
      } as any);

      prismaMock.installedMarketplaceApp.delete.mockResolvedValueOnce({
        id: 'inst_1',
      } as any);

      const res = await uninstallMarketplaceApp('walletpush', { agencyId });
      expect(res.success).toBe(true);
      expect(prismaMock.installedMarketplaceApp.delete).toHaveBeenCalledWith({
        where: { id: 'inst_1' },
      });
    });
  });

  describe('2. Agency Services & Add-ons', () => {
    it('renvoie les offres de services regroupées par catégorie', async () => {
      prismaMock.agencyServiceOffer.findMany.mockResolvedValueOnce([
        { id: 'srv_1', category: 'SETUP_SERVICES', title: 'Configuration Pro' } as any,
        { id: 'srv_2', category: 'WHITELABEL_MOBILE', title: 'App Mobile' } as any,
        { id: 'srv_3', category: 'AI_AGENTS_PLATFORM', title: 'IA Vocale' } as any,
      ]);

      const data = await getAgencyServiceOffers();
      expect(data.setupServices).toHaveLength(1);
      expect(data.whiteLabelMobile).toHaveLength(1);
      expect(data.aiAgentsPlatform).toHaveLength(1);
      expect(data.allOffers).toHaveLength(3);
    });

    it('crée une demande de commande de service (ServiceOrderRequest)', async () => {
      prismaMock.serviceOrderRequest.create.mockResolvedValueOnce({
        id: 'order_1',
        agencyId,
        contactName: 'Alice Martin',
        contactEmail: 'alice@example.com',
        status: 'PENDING',
      } as any);

      const order = await createServiceOrderRequest(agencyId, {
        contactName: 'Alice Martin',
        contactEmail: 'alice@example.com',
        notes: 'Besoin urgent de configuration WhatsApp',
      });

      expect(order.contactName).toBe('Alice Martin');
      expect(order.status).toBe('PENDING');
      expect(prismaMock.serviceOrderRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          agencyId,
          contactName: 'Alice Martin',
          contactEmail: 'alice@example.com',
          status: 'PENDING',
        }),
        include: { offer: true },
      });
    });
  });

  describe('3. Template Library — Filtering & Isolation', () => {
    it('filtre les modèles par type d’actif (FUNNEL) et catégorie', async () => {
      prismaMock.templateLibraryItem.findMany.mockResolvedValueOnce([
        { id: 'tpl_1', assetType: 'FUNNEL', category: 'Coaching', title: 'Tunnel Coach' } as any,
      ]);
      prismaMock.templateLibraryItem.count.mockResolvedValue(1);

      const res = await getTemplateLibraryItems({
        assetType: 'FUNNEL',
        category: 'Coaching',
        agencyId,
      });

      expect(res.templates).toHaveLength(1);
      expect(res.templates[0]?.assetType).toBe('FUNNEL');
      expect(res.templates[0]?.category).toBe('Coaching');
    });

    it('crée un modèle propre à l’agence (scope MINE)', async () => {
      prismaMock.templateLibraryItem.create.mockResolvedValueOnce({
        id: 'tpl_agency_1',
        agencyId,
        assetType: 'WEBSITE',
        title: 'Mon Site Agence',
        category: 'Immobilier',
        status: 'DRAFT',
      } as any);

      const created = await createTemplateLibraryItem(agencyId, {
        assetType: 'WEBSITE',
        title: 'Mon Site Agence',
        category: 'Immobilier',
        status: 'DRAFT',
      });

      expect(created.agencyId).toBe(agencyId);
      expect(created.status).toBe('DRAFT');
    });
  });

  describe('4. Partner Profiles & Missions', () => {
    it('filtre les partenaires certifiés', async () => {
      prismaMock.partnerProfile.findMany.mockResolvedValueOnce([
        { id: 'prt_1', name: 'WebBoost', tier: 'CERTIFIED', rating: 4.9 } as any,
      ]);

      const res = await getPartnerProfiles({ tier: 'CERTIFIED' });
      expect(res.partners).toHaveLength(1);
      expect(res.partners[0]?.tier).toBe('CERTIFIED');
    });

    it('enregistre une mission pour les partenaires', async () => {
      prismaMock.partnerJobRequest.create.mockResolvedValueOnce({
        id: 'job_1',
        agencyId,
        title: 'Mission Tunnel',
        status: 'OPEN',
      } as any);

      const job = await createPartnerJobRequest(agencyId, {
        title: 'Mission Tunnel',
        description: 'Mise en place complète d’un tunnel de vente',
      });

      expect(job.status).toBe('OPEN');
      expect(job.title).toBe('Mission Tunnel');
    });
  });

  describe('5. Ideas & Roadmap — Posts & Unique Vote Toggling', () => {
    it('crée une suggestion avec vote initial de l’auteur', async () => {
      prismaMock.ideaBoard.findUnique.mockResolvedValueOnce({
        id: 'board_crm',
        key: 'crm',
        name: 'CRM',
      } as any);

      prismaMock.ideaPost.create.mockResolvedValueOnce({
        id: 'post_1',
        boardKey: 'crm',
        title: 'Export WhatsApp Leads',
        details: 'Ajouter un bouton d’export CSV',
        status: 'UNDER_REVIEW',
        votesCount: 1,
        authorId: userId,
      } as any);

      prismaMock.ideaVote.create.mockResolvedValueOnce({
        id: 'vote_1',
        postId: 'post_1',
        userId,
      } as any);

      prismaMock.ideaBoard.update.mockResolvedValueOnce({} as any);

      const post = await createIdeaPost(userId, {
        boardKey: 'crm',
        title: 'Export WhatsApp Leads',
        details: 'Ajouter un bouton d’export CSV',
      });

      expect(post.title).toBe('Export WhatsApp Leads');
      expect(post.votesCount).toBe(1);
      expect(prismaMock.ideaVote.create).toHaveBeenCalledWith({
        data: { postId: 'post_1', userId },
      });
    });

    it('bascule le vote en ajout s’il n’existait pas (toggle vote -> +1)', async () => {
      prismaMock.ideaVote.findUnique.mockResolvedValueOnce(null);
      prismaMock.ideaVote.create.mockResolvedValueOnce({
        id: 'vote_2',
        postId: 'post_1',
        userId,
      } as any);

      prismaMock.ideaPost.update.mockResolvedValueOnce({
        id: 'post_1',
        votesCount: 5,
      } as any);

      const res = await toggleIdeaVote('post_1', userId);
      expect(res.voted).toBe(true);
      expect(res.votesCount).toBe(5);
      expect(prismaMock.ideaVote.create).toHaveBeenCalledTimes(1);
    });

    it('retire le vote si l’utilisateur avait déjà voté (toggle vote -> -1)', async () => {
      prismaMock.ideaVote.findUnique.mockResolvedValueOnce({
        id: 'vote_existing',
        postId: 'post_1',
        userId,
      } as any);

      prismaMock.ideaVote.delete.mockResolvedValueOnce({ id: 'vote_existing' } as any);
      prismaMock.ideaPost.update.mockResolvedValueOnce({
        id: 'post_1',
        votesCount: 4,
      } as any);

      const res = await toggleIdeaVote('post_1', userId);
      expect(res.voted).toBe(false);
      expect(res.votesCount).toBe(4);
      expect(prismaMock.ideaVote.delete).toHaveBeenCalledWith({
        where: { id: 'vote_existing' },
      });
    });
  });
});
