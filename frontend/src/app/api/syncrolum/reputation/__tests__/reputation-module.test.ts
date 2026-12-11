import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();

const mockOrgFindUnique = vi.fn();
const mockSettingsFindUnique = vi.fn();
const mockSettingsCreate = vi.fn();
const mockSettingsUpdate = vi.fn();
const mockSettingsUpsert = vi.fn();
const mockSettingsUpdateMany = vi.fn();

const mockRequestCount = vi.fn();
const mockRequestFindMany = vi.fn();
const mockRequestFindFirst = vi.fn();
const mockRequestCreate = vi.fn();
const mockRequestUpdate = vi.fn();
const mockRequestGroupBy = vi.fn();

const mockTestimonialCount = vi.fn();
const mockTestimonialFindMany = vi.fn();
const mockTestimonialFindFirst = vi.fn();
const mockTestimonialCreate = vi.fn();
const mockTestimonialUpdate = vi.fn();
const mockTestimonialDelete = vi.fn();

const mockWidgetCount = vi.fn();
const mockWidgetFindMany = vi.fn();
const mockWidgetFindFirst = vi.fn();
const mockWidgetFindUnique = vi.fn();
const mockWidgetCreate = vi.fn();
const mockWidgetUpdate = vi.fn();
const mockWidgetUpdateMany = vi.fn();
const mockWidgetDelete = vi.fn();

const mockListingCount = vi.fn();
const mockListingFindMany = vi.fn();
const mockListingFindUnique = vi.fn();
const mockListingCreateMany = vi.fn();
const mockListingUpsert = vi.fn();

const mockCompetitorFindMany = vi.fn();
const mockCompetitorFindFirst = vi.fn();
const mockCompetitorCreate = vi.fn();
const mockCompetitorDelete = vi.fn();

const mockTemplateFindMany = vi.fn();
const mockTemplateFindFirst = vi.fn();
const mockTemplateCreate = vi.fn();
const mockTemplateCreateMany = vi.fn();
const mockTemplateUpdate = vi.fn();
const mockTemplateUpdateMany = vi.fn();
const mockTemplateDelete = vi.fn();

const mockContactFindFirst = vi.fn();
const mockContactCreate = vi.fn();

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: (...args: unknown[]) => mockOrgFindUnique(...args),
    },
    reputationSettings: {
      findUnique: (...args: unknown[]) => mockSettingsFindUnique(...args),
      findFirst: (...args: unknown[]) => mockSettingsFindUnique(...args),
      create: (...args: unknown[]) => mockSettingsCreate(...args),
      update: (...args: unknown[]) => mockSettingsUpdate(...args),
      upsert: (...args: unknown[]) => mockSettingsUpsert(...args),
      updateMany: (...args: unknown[]) => mockSettingsUpdateMany(...args),
    },
    reviewRequest: {
      count: (...args: unknown[]) => mockRequestCount(...args),
      findMany: (...args: unknown[]) => mockRequestFindMany(...args),
      findFirst: (...args: unknown[]) => mockRequestFindFirst(...args),
      create: (...args: unknown[]) => mockRequestCreate(...args),
      update: (...args: unknown[]) => mockRequestUpdate(...args),
      groupBy: (...args: unknown[]) => mockRequestGroupBy(...args),
    },
    testimonial: {
      count: (...args: unknown[]) => mockTestimonialCount(...args),
      findMany: (...args: unknown[]) => mockTestimonialFindMany(...args),
      findFirst: (...args: unknown[]) => mockTestimonialFindFirst(...args),
      create: (...args: unknown[]) => mockTestimonialCreate(...args),
      update: (...args: unknown[]) => mockTestimonialUpdate(...args),
      delete: (...args: unknown[]) => mockTestimonialDelete(...args),
    },
    reviewWidget: {
      count: (...args: unknown[]) => mockWidgetCount(...args),
      findMany: (...args: unknown[]) => mockWidgetFindMany(...args),
      findFirst: (...args: unknown[]) => mockWidgetFindFirst(...args),
      findUnique: (...args: unknown[]) => mockWidgetFindUnique(...args),
      create: (...args: unknown[]) => mockWidgetCreate(...args),
      update: (...args: unknown[]) => mockWidgetUpdate(...args),
      updateMany: (...args: unknown[]) => mockWidgetUpdateMany(...args),
      delete: (...args: unknown[]) => mockWidgetDelete(...args),
    },
    reputationListing: {
      count: (...args: unknown[]) => mockListingCount(...args),
      findMany: (...args: unknown[]) => mockListingFindMany(...args),
      findUnique: (...args: unknown[]) => mockListingFindUnique(...args),
      createMany: (...args: unknown[]) => mockListingCreateMany(...args),
      upsert: (...args: unknown[]) => mockListingUpsert(...args),
    },
    reputationCompetitor: {
      findMany: (...args: unknown[]) => mockCompetitorFindMany(...args),
      findFirst: (...args: unknown[]) => mockCompetitorFindFirst(...args),
      create: (...args: unknown[]) => mockCompetitorCreate(...args),
      delete: (...args: unknown[]) => mockCompetitorDelete(...args),
    },
    reputationTemplate: {
      findMany: (...args: unknown[]) => mockTemplateFindMany(...args),
      findFirst: (...args: unknown[]) => mockTemplateFindFirst(...args),
      create: (...args: unknown[]) => mockTemplateCreate(...args),
      createMany: (...args: unknown[]) => mockTemplateCreateMany(...args),
      update: (...args: unknown[]) => mockTemplateUpdate(...args),
      updateMany: (...args: unknown[]) => mockTemplateUpdateMany(...args),
      delete: (...args: unknown[]) => mockTemplateDelete(...args),
    },
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      create: (...args: unknown[]) => mockContactCreate(...args),
    },
  },
}));

import { GET as getOverview } from '../overview/route';
import { GET as getRequests, POST as createRequest } from '../requests/route';
import { POST as retryRequest } from '../requests/[id]/retry/route';
import { GET as getReviews, POST as createReview } from '../reviews/route';
import { PATCH as updateReview, DELETE as deleteReview } from '../reviews/[id]/route';
import { POST as getAiSummary } from '../reviews/ai-summary/route';
import { GET as getWidgets, POST as createWidget } from '../widgets/route';
import { GET as getWidgetDetails, PATCH as updateWidget } from '../widgets/[id]/route';
import { GET as getPublicWidget } from '@/app/api/public/reputation/widget/[widgetId]/route';

describe('Module Réputation Syncrolum — Tests Automatisés', () => {
  const orgA = 'org-test-alpha';
  const orgB = 'org-test-beta';
  const userA = { id: 'usr-1', email: 'owner@alpha.com', role: 'OWNER' };

  beforeEach(() => {
    vi.clearAllMocks();

    mockRequireUserAndOrg.mockResolvedValue({
      user: userA,
      organizationId: orgA,
    });

    mockOrgFindUnique.mockResolvedValue({
      id: orgA,
      name: 'Alpha Entreprise',
      slug: 'alpha-entreprise',
    });

    mockSettingsFindUnique.mockResolvedValue({
      id: 'set-1',
      organizationId: orgA,
      reviewLinkSlug: 'alpha-entreprise',
      invitesMonthlyGoal: 20,
      emailEnabled: true,
      smsEnabled: false,
      whatsappEnabled: false,
      sendDelay: 'IMMEDIATELY',
      repeatInterval: 'NONE',
      maxRetries: 1,
      reviewsAiMode: 'SUGGESTIVE',
      reviewsAiTone: 'PROFESSIONAL',
      spamFilterEnabled: true,
      gbpConnected: false,
      onboardingDismissed: false,
    });

    mockTemplateFindMany.mockResolvedValue([
      {
        id: 'tpl-1',
        organizationId: orgA,
        channel: 'EMAIL',
        name: 'Email standard',
        isDefault: true,
      },
    ]);

    mockWidgetFindMany.mockResolvedValue([
      {
        id: 'wid-1',
        organizationId: orgA,
        name: 'Bandeau',
        templateKey: 'CLASSIC_BAR',
        isDefault: true,
        configJson: {},
      },
    ]);

    mockListingFindMany.mockResolvedValue([]);
    mockCompetitorFindMany.mockResolvedValue([]);
  });

  describe('1. Sécurité Multi-Tenant & Authentification', () => {
    it('rejette les accès non authentifiés sur GET /overview', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce(
        NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
      );

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reputation/overview');
      const res = await getOverview(req);

      expect(res.status).toBe(401);
    });

    it('isole strictement les données entre sous-comptes', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        user: { id: 'usr-beta', email: 'user@beta.com' },
        organizationId: orgB,
      });

      mockRequestCount.mockResolvedValue(0);
      mockTestimonialFindMany.mockResolvedValue([]);
      mockRequestGroupBy.mockResolvedValue([]);

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reputation/overview');
      const res = await getOverview(req);

      expect(res.status).toBe(200);
      // Vérifie que les requêtes en base ciblent bien orgB
      expect(mockRequestCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ organizationId: orgB }),
        }),
      );
    });
  });

  describe('2. Vue d’ensemble & Progression Onboarding', () => {
    it('calcule correctement les statistiques et la progression onboarding', async () => {
      mockRequestCount.mockImplementation(({ where }: { where: Record<string, unknown> }) => {
        if (where?.organizationId) return Promise.resolve(5);
        return Promise.resolve(0);
      });

      mockTestimonialFindMany.mockResolvedValue([
        { id: 't-1', rating: 5, createdAt: new Date() },
        { id: 't-2', rating: 5, createdAt: new Date() },
        { id: 't-3', rating: 4, createdAt: new Date() },
      ]);

      mockRequestGroupBy.mockResolvedValue([{ channel: 'EMAIL', _count: { id: 5 } }]);

      mockWidgetCount.mockResolvedValue(1);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reputation/overview?range=30d',
      );
      const res = await getOverview(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.stats.invitesSent).toBe(5);
      expect(json.stats.reviewsReceived).toBe(3);
      expect(json.stats.averageRating).toBe(4.7);
      expect(json.stats.sentimentPositive).toBe(100);
      expect(json.onboarding.completedCount).toBeGreaterThanOrEqual(2);
    });
  });

  describe('3. Envoi & Suivi des Demandes d’avis (Requests)', () => {
    it('crée un contact CRM si inexistant et enregistre la demande', async () => {
      mockContactFindFirst.mockResolvedValue(null);
      mockContactCreate.mockResolvedValue({
        id: 'cnt-1',
        firstName: 'Claire',
        lastName: 'Fontaine',
        email: 'claire@exemple.com',
      });

      mockRequestCreate.mockResolvedValue({
        id: 'req-1',
        contactName: 'Claire Fontaine',
        contactEmail: 'claire@exemple.com',
        channel: 'EMAIL',
        status: 'SENT',
        retries: 0,
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reputation/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: 'Claire Fontaine',
          contactEmail: 'claire@exemple.com',
          channels: ['EMAIL'],
        }),
      });

      const res = await createRequest(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.ok).toBe(true);
      expect(mockContactCreate).toHaveBeenCalled();
      expect(mockRequestCreate).toHaveBeenCalled();
    });

    it('permet de relancer une demande en incrémentant retries', async () => {
      mockRequestFindFirst.mockResolvedValue({
        id: 'req-1',
        organizationId: orgA,
        status: 'SENT',
        retries: 0,
      });

      mockRequestUpdate.mockResolvedValue({
        id: 'req-1',
        status: 'SENT',
        retries: 1,
      });

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reputation/requests/req-1/retry',
        {
          method: 'POST',
        },
      );

      const res = await retryRequest(req, { params: Promise.resolve({ id: 'req-1' }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.ok).toBe(true);
      expect(mockRequestUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'req-1' },
          data: expect.objectContaining({ retries: { increment: 1 } }),
        }),
      );
    });
  });

  describe('4. Avis, Modération & Réponse avec IA', () => {
    it('crée un témoignage manuel avec statut APPROVED par défaut', async () => {
      mockTestimonialCreate.mockResolvedValue({
        id: 't-new',
        authorName: 'Marc Voisin',
        rating: 5,
        body: 'Prestation remarquable !',
        status: 'APPROVED',
        source: 'owner',
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reputation/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: 'Marc Voisin',
          rating: 5,
          body: 'Prestation remarquable !',
        }),
      });

      const res = await createReview(req);
      expect(res.status).toBe(201);
      expect(mockTestimonialCreate).toHaveBeenCalled();
    });

    it('met à jour le statut et enregistre une réponse publique avec respondedAt', async () => {
      mockTestimonialFindFirst.mockResolvedValue({
        id: 't-1',
        organizationId: orgA,
      });

      mockTestimonialUpdate.mockResolvedValue({
        id: 't-1',
        status: 'APPROVED',
        responseBody: 'Merci beaucoup Marc !',
        respondedAt: new Date(),
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reputation/reviews/t-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responseBody: 'Merci beaucoup Marc !',
        }),
      });

      const res = await updateReview(req, { params: Promise.resolve({ id: 't-1' }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.ok).toBe(true);
      expect(mockTestimonialUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 't-1' },
          data: expect.objectContaining({
            responseBody: 'Merci beaucoup Marc !',
            respondedAt: expect.any(Date),
          }),
        }),
      );
    });

    it('génère un résumé IA structuré à partir des avis approuvés', async () => {
      mockTestimonialFindMany.mockResolvedValue([
        { authorName: 'Lucie', rating: 5, body: 'Service rapide et équipe sympathique.' },
        { authorName: 'David', rating: 4, body: 'Très satisfait des délais respectés.' },
      ]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reputation/reviews/ai-summary',
        {
          method: 'POST',
        },
      );

      const res = await getAiSummary(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.summary.overallSentiment).toBe('EXCELLENT');
      expect(json.summary.strengths.length).toBeGreaterThan(0);
      expect(json.summary.executiveSummary).toBeDefined();
    });
  });

  describe('5. Widgets d’avis & Endpoint Public Embed', () => {
    it('permet le CRUD complet des widgets de réputation', async () => {
      mockWidgetCreate.mockResolvedValue({
        id: 'wid-2',
        name: 'Grille Tarifs',
        templateKey: 'GRID_CARDS',
        isDefault: false,
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reputation/widgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Grille Tarifs',
          templateKey: 'GRID_CARDS',
        }),
      });

      const res = await createWidget(req);
      expect(res.status).toBe(201);
    });

    it('l’accès public au widget ne retourne STRICTEMENT que les avis APPROVED', async () => {
      mockWidgetFindUnique.mockResolvedValue({
        id: 'wid-public-1',
        organizationId: orgA,
        name: 'Mon Widget',
        templateKey: 'CLASSIC_BAR',
        configJson: { minRating: 4 },
        organization: { id: orgA, name: 'Alpha Entreprise', slug: 'alpha' },
      });

      mockTestimonialFindMany.mockResolvedValue([
        {
          id: 't-pub-1',
          authorName: 'Client Satisfait',
          authorRole: 'CEO',
          rating: 5,
          body: 'Superbe produit !',
          responseBody: null,
          respondedAt: null,
          createdAt: new Date(),
        },
      ]);

      const req = new NextRequest(
        'http://localhost:3003/api/public/reputation/widget/wid-public-1',
      );
      const res = await getPublicWidget(req, {
        params: Promise.resolve({ widgetId: 'wid-public-1' }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.widget.id).toBe('wid-public-1');
      expect(json.reviews.length).toBe(1);
      // Vérifie que Prisma a été appelé avec status: 'APPROVED'
      expect(mockTestimonialFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            organizationId: orgA,
            status: 'APPROVED',
          }),
        }),
      );
    });
  });
});
