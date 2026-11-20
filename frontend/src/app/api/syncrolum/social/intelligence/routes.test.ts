/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

// Mock de l'authentification requireUserAndOrg
vi.mock('../../_helpers', () => ({
  requireUserAndOrg: vi.fn(),
  jsonError: (code: string, status = 400, message?: string) => {
    return NextResponse.json({ error: code, message: message ?? code }, { status });
  },
}));

// Mock du quota Redis
vi.mock('@/lib/syncrolum/social/quota', () => ({
  incrementSocialSearchQuota: vi.fn(),
  getSocialSearchQuota: vi.fn(),
}));

// Mock de l'analyseur
vi.mock('@/lib/syncrolum/social/topic-analyzer', () => ({
  analyzeTopicKeyword: vi.fn().mockResolvedValue({
    mentionsCount: 269,
    negativeMentions: 85,
    sentimentScore: 45,
    topDriverNetwork: 'LinkedIn',
    topQuote: {
      author: '@growthmarketer',
      text: 'Great product launch!',
      reactions: '4.2K',
      reposts: '312',
      network: 'LinkedIn',
    },
  }),
}));

// Mock de prisma
vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    socialListeningTopic: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    socialListeningAlert: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

import { requireUserAndOrg } from '../../_helpers';
import { incrementSocialSearchQuota } from '@/lib/syncrolum/social/quota';
import { prisma } from '@/lib/server/prisma';
import { POST as searchPOST } from './search/route';
import { POST as topicsPOST } from './topics/route';
import { DELETE as topicDELETE } from './topics/[id]/route';
import { POST as alertsPOST } from './alerts/route';

const mockRequireUserAndOrg = vi.mocked(requireUserAndOrg);
const mockIncrementQuota = vi.mocked(incrementSocialSearchQuota);
const mockPrisma = vi.mocked(prisma);

const dummyAuth = {
  user: { id: 'usr-1', email: 'leader@dynace.com' },
  userId: 'usr-1',
  organization: { id: 'org-1', name: 'Dynace Team' },
  organizationId: 'org-1',
  membership: { role: 'OWNER' },
} as any;

describe('Social Intelligence API Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue(dummyAuth);
  });

  describe('POST /api/syncrolum/social/intelligence/search', () => {
    it('renvoie 429 QUOTA_EXCEEDED si le quota journalier de 100 est dépassé', async () => {
      mockIncrementQuota.mockResolvedValueOnce({
        allowed: false,
        usedToday: 101,
        limit: 100,
        remaining: 0,
      });

      const req = new NextRequest('http://test/api/syncrolum/social/intelligence/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'Dynace' }),
      });

      const res = await searchPOST(req);
      expect(res.status).toBe(429);
      const json = await res.json();
      expect(json.error).toBe('QUOTA_EXCEEDED');
      expect(json.dailyLimit).toBe(100);
    });

    it('renvoie 200 avec les insights quand le quota est valide', async () => {
      mockIncrementQuota.mockResolvedValueOnce({
        allowed: true,
        usedToday: 15,
        limit: 100,
        remaining: 85,
      });

      const req = new NextRequest('http://test/api/syncrolum/social/intelligence/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'HighLevel' }),
      });

      const res = await searchPOST(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.searchesToday).toBe(15);
      expect(json.insights.topDriverNetwork).toBe('LinkedIn');
    });
  });

  describe('POST /api/syncrolum/social/intelligence/topics', () => {
    it('refuse en 400 si l’organisation a déjà atteint la limite de 25 sujets', async () => {
      (mockPrisma.socialListeningTopic.count as any).mockResolvedValueOnce(25);

      const req = new NextRequest('http://test/api/syncrolum/social/intelligence/topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Topic 26' }),
      });

      const res = await topicsPOST(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.message).toContain('Limite de 25 sujets');
    });

    it('crée le topic si sous la limite de 25', async () => {
      (mockPrisma.socialListeningTopic.count as any).mockResolvedValueOnce(5);
      (mockPrisma.socialListeningTopic.create as any).mockResolvedValueOnce({
        id: 'top-1',
        title: 'Nouveau MLM',
        organizationId: 'org-1',
      } as any);

      const req = new NextRequest('http://test/api/syncrolum/social/intelligence/topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Nouveau MLM' }),
      });

      const res = await topicsPOST(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.savedCount).toBe(6);
    });
  });

  describe('Isolation multi-tenant', () => {
    it('DELETE topic renvoie 404 si le topic appartient à une autre organisation', async () => {
      (mockPrisma.socialListeningTopic.findUnique as any).mockResolvedValueOnce({
        id: 'top-foreign',
        organizationId: 'org-OTHER',
      } as any);

      const req = new NextRequest(
        'http://test/api/syncrolum/social/intelligence/topics/top-foreign',
        {
          method: 'DELETE',
        },
      );

      const res = await topicDELETE(req, { params: Promise.resolve({ id: 'top-foreign' }) });
      expect(res.status).toBe(404);
      expect(mockPrisma.socialListeningTopic.delete).not.toHaveBeenCalled();
    });

    it('POST alert renvoie 404 si le topicId appartient à une autre organisation', async () => {
      (mockPrisma.socialListeningTopic.findUnique as any).mockResolvedValueOnce({
        id: 'top-foreign',
        organizationId: 'org-OTHER',
      } as any);

      const req = new NextRequest('http://test/api/syncrolum/social/intelligence/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          name: 'Fake Alert',
          recipientEmails: ['test@example.com'],
        }),
      });

      const res = await alertsPOST(req);
      expect(res.status).toBe(404);
      expect(mockPrisma.socialListeningAlert.create).not.toHaveBeenCalled();
    });
  });
});
