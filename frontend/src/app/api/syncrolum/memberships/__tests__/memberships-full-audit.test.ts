import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const { mockDb, mockRequireUserAndOrg } = vi.hoisted(() => {
  const mockRequireUserAndOrg = vi.fn().mockResolvedValue({
    userId: 'test_user_memberships',
    organizationId: 'test_org_memberships_audit',
  });

  const mockDb = {
    portalMember: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
    clientPortalConfig: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    credentialTemplate: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    courseProduct: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    courseCategory: {
      findFirst: vi.fn(),
    },
    courseLesson: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    courseProgress: {
      upsert: vi.fn(),
    },
    communityGroup: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    communityChannel: {
      findFirst: vi.fn(),
    },
    communityPost: {
      create: vi.fn(),
    },
    courseOffer: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    contact: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(async (cb: (tx: any) => Promise<any>) => {
      const tx = {
        courseProduct: {
          create: vi.fn(async ({ data }: any) => ({ id: 'course_mlm_1', ...data })),
        },
        courseCategory: {
          create: vi.fn(async ({ data }: any) => ({ id: `cat_${Date.now()}`, ...data })),
        },
        courseLesson: {
          create: vi.fn(async ({ data }: any) => ({ id: `les_${Date.now()}`, ...data })),
        },
        courseOffer: {
          create: vi.fn(async ({ data }: any) => ({ id: 'offer_mlm_1', ...data })),
        },
        courseOfferProduct: {
          create: vi.fn(async ({ data }: any) => ({ id: 'oop_1', ...data })),
        },
        credentialTemplate: {
          create: vi.fn(async ({ data }: any) => ({ id: 'cred_tpl_1', ...data })),
        },
      };
      return cb(tx);
    }),
  };
  return { mockDb, mockRequireUserAndOrg };
});

// Mock Auth Helper
vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: vi.fn((code: string, status: number) => Response.json({ error: code }, { status })),
  pickDefined: vi.fn((obj: Record<string, any>) => obj),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: mockDb,
}));

import { GET as getMarketplace, POST as importMarketplace } from '../marketplace/import/route';
import {
  GET as getCredentialTemplates,
  POST as createCredentialTemplate,
} from '../credentials/templates/route';
import { POST as generateMagicLink } from '../portal/magic-link/route';
import { POST as recordProgress } from '../../../public/portal/[portalSlug]/courses/[courseId]/progress/route';
import { POST as createCommunityPost } from '../../../public/portal/[portalSlug]/communities/[groupSlug]/posts/route';
import { POST as processCheckout } from '../../../public/portal/[portalSlug]/offers/[offerSlug]/checkout/route';

describe('Memberships LMS Module — Full Audit & Real Templates Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'test_user_memberships',
      organizationId: 'test_org_memberships_audit',
    });
    mockDb.courseProduct.findFirst.mockResolvedValue(null);
    mockDb.courseOffer.findUnique.mockResolvedValue(null);
    mockDb.credentialTemplate.findFirst.mockResolvedValue(null);
    mockDb.credentialTemplate.findMany.mockResolvedValue([
      { id: 'cred_1', title: 'Certificat 1' },
      { id: 'cred_2', title: 'Certificat 2' },
      { id: 'cred_3', title: 'Certificat 3' },
    ]);
  });

  it('GET /api/syncrolum/memberships/marketplace/import returns all 4 pedagogical templates and 3 certificates', async () => {
    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/memberships/marketplace/import',
    );
    const res = await getMarketplace(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.courses).toBeDefined();
    expect(body.courses.length).toBe(4);
    expect(body.courses.some((t: any) => t.id === 'mlm-duplication')).toBe(true);
    expect(body.courses.some((t: any) => t.id === 'sales-mastery')).toBe(true);
    expect(body.courses.some((t: any) => t.id === 'vip-coaching')).toBe(true);
    expect(body.courses.some((t: any) => t.id === 'digital-creator')).toBe(true);
    expect(body.certificates.length).toBe(3);
  });

  it('POST /api/syncrolum/memberships/marketplace/import imports a full course atomically via transaction', async () => {
    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/memberships/marketplace/import',
      {
        method: 'POST',
        body: JSON.stringify({
          templateId: 'mlm-duplication',
        }),
      },
    );

    const res = await importMarketplace(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.product.id).toBe('course_mlm_1');
    expect(mockDb.$transaction).toHaveBeenCalled();
  });

  it('POST /api/syncrolum/memberships/marketplace/import rejects unknown templateId with 404', async () => {
    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/memberships/marketplace/import',
      {
        method: 'POST',
        body: JSON.stringify({
          templateId: 'inexistent-template-id',
        }),
      },
    );

    const res = await importMarketplace(req);
    expect(res.status).toBe(404);
  });

  it('POST /api/syncrolum/memberships/credentials/templates with seedDefaults: true seeds all official templates', async () => {
    mockDb.credentialTemplate.create.mockResolvedValue({ id: 'cred_default_1' });

    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/memberships/credentials/templates',
      {
        method: 'POST',
        body: JSON.stringify({ seedDefaults: true }),
      },
    );

    const res = await createCredentialTemplate(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.templates).toBeDefined();
    expect(body.templates.length).toBe(3);
    expect(mockDb.credentialTemplate.create).toHaveBeenCalledTimes(3);
  });

  it('POST /api/syncrolum/memberships/portal/magic-link generates a secure 48h token for a member', async () => {
    mockDb.portalMember.findUnique.mockResolvedValue(null);
    mockDb.portalMember.create.mockResolvedValue({
      id: 'member_123',
      email: 'apprenant@example.com',
      fullName: 'Awa Traoré',
      magicToken: 'mock_magic_token_123',
      magicExpiresAt: new Date(Date.now() + 48 * 3600 * 1000),
    });
    mockDb.clientPortalConfig.findUnique.mockResolvedValue({
      portalSlug: 'syncrolum',
    });

    const req = new NextRequest(
      'http://localhost:3003/api/syncrolum/memberships/portal/magic-link',
      {
        method: 'POST',
        body: JSON.stringify({
          email: 'apprenant@example.com',
          fullName: 'Awa Traoré',
        }),
      },
    );

    const res = await generateMagicLink(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.email).toBe('apprenant@example.com');
    expect(body.magicLink).toContain('/portal/syncrolum/login?token=');
  });

  it('POST /api/public/portal/[portalSlug]/courses/[courseId]/progress records lesson completion', async () => {
    mockDb.clientPortalConfig.findUnique.mockResolvedValue({
      id: 'portal_cfg_1',
      organizationId: 'test_org_memberships_audit',
    });
    mockDb.courseProduct.findFirst.mockResolvedValue({
      id: 'course_123',
      organizationId: 'test_org_memberships_audit',
    });
    mockDb.courseLesson.findFirst.mockResolvedValue({
      id: 'lesson_456',
    });
    mockDb.portalMember.findFirst.mockResolvedValue({
      id: 'member_789',
    });
    mockDb.courseProgress.upsert.mockResolvedValue({
      id: 'prog_1',
      completed: true,
      completedAt: new Date(),
    });

    const req = new NextRequest(
      'http://localhost:3003/api/public/portal/syncrolum/courses/course_123/progress',
      {
        method: 'POST',
        body: JSON.stringify({
          lessonId: 'lesson_456',
          completed: true,
        }),
      },
    );

    const res = await recordProgress(req, {
      params: Promise.resolve({ portalSlug: 'syncrolum', courseId: 'course_123' }),
    });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mockDb.courseProgress.upsert).toHaveBeenCalled();
  });

  it('POST /api/public/portal/[portalSlug]/communities/[groupSlug]/posts creates a community post', async () => {
    mockDb.clientPortalConfig.findUnique.mockResolvedValue({
      id: 'portal_cfg_1',
      organizationId: 'test_org_memberships_audit',
    });
    mockDb.communityGroup.findFirst.mockResolvedValue({
      id: 'group_123',
      organizationId: 'test_org_memberships_audit',
      channels: [{ id: 'chan_general' }],
    });
    mockDb.communityPost.create.mockResolvedValue({
      id: 'post_123',
      channelId: 'chan_general',
      channel: { name: 'Général' },
      contentHtml: '<p>Bonjour à tous les apprenants !</p>',
      authorName: 'Jean Dupont',
      likesCount: 0,
      pinned: false,
      createdAt: new Date(),
    });

    const req = new NextRequest(
      'http://localhost:3003/api/public/portal/syncrolum/communities/leaders/posts',
      {
        method: 'POST',
        body: JSON.stringify({
          contentHtml: '<p>Bonjour à tous les apprenants !</p>',
          authorName: 'Jean Dupont',
        }),
      },
    );

    const res = await createCommunityPost(req, {
      params: Promise.resolve({ portalSlug: 'syncrolum', groupSlug: 'leaders' }),
    });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.post.id).toBe('post_123');
  });

  it('POST /api/public/portal/[portalSlug]/offers/[offerSlug]/checkout registers member and returns token', async () => {
    mockDb.clientPortalConfig.findUnique.mockResolvedValue({
      id: 'portal_cfg_1',
      organizationId: 'test_org_memberships_audit',
    });
    mockDb.courseOffer.findFirst.mockResolvedValue({
      id: 'offer_123',
      slug: 'offre-speciale',
      organizationId: 'test_org_memberships_audit',
      products: [{ courseId: 'course_mlm_1' }],
    });
    mockDb.contact.findFirst.mockResolvedValue(null);
    mockDb.contact.create.mockResolvedValue({ id: 'contact_new' });
    mockDb.portalMember.upsert.mockResolvedValue({
      id: 'member_new',
      email: 'nouveau@client.com',
      magicToken: 'tok_abc',
    });

    const req = new NextRequest(
      'http://localhost:3003/api/public/portal/syncrolum/offers/offre-speciale/checkout',
      {
        method: 'POST',
        body: JSON.stringify({
          email: 'nouveau@client.com',
          fullName: 'Kone Noko',
          paymentMethod: 'MOBILE_MONEY',
        }),
      },
    );

    const res = await processCheckout(req, {
      params: Promise.resolve({ portalSlug: 'syncrolum', offerSlug: 'offre-speciale' }),
    });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.accessUrl).toContain('/portal/syncrolum/courses/');
  });
});
