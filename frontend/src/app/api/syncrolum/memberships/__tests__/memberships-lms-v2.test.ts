import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockPortalFindUnique = vi.fn();
const mockPortalCreate = vi.fn();
const mockPortalUpdate = vi.fn();
const mockPortalMemberFindUnique = vi.fn();
const mockPortalMemberFindFirst = vi.fn();
const mockPortalMemberCreate = vi.fn();
const mockPortalMemberUpdate = vi.fn();
const mockCourseProductFindMany = vi.fn();
const mockCourseProductFindUnique = vi.fn();
const mockCourseProductCreate = vi.fn();
const mockCourseCategoryCreate = vi.fn();
const mockCourseLessonCreate = vi.fn();
const mockOfferFindMany = vi.fn();
const mockOfferFindUnique = vi.fn();
const mockOfferCreate = vi.fn();
const mockCommunityGroupFindMany = vi.fn();
const mockCommunityGroupFindUnique = vi.fn();
const mockCommunityGroupCreate = vi.fn();
const mockTemplateFindMany = vi.fn();
const mockTemplateCreate = vi.fn();
const mockIssuedCreate = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (msg: string, status = 400) =>
    new Response(JSON.stringify({ error: msg }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: vi
        .fn()
        .mockResolvedValue({ id: 'org_abidjan', slug: 'org-abidjan', name: 'Académie Abidjan' }),
    },
    user: {
      findUnique: vi
        .fn()
        .mockResolvedValue({ id: 'user_123', email: 'admin@syncrolum.ci', name: 'Admin Test' }),
    },
    contact: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    clientPortalConfig: {
      findUnique: (...args: unknown[]) => mockPortalFindUnique(...args),
      create: (...args: unknown[]) => mockPortalCreate(...args),
      update: (...args: unknown[]) => mockPortalUpdate(...args),
    },
    portalMember: {
      findUnique: (...args: unknown[]) => mockPortalMemberFindUnique(...args),
      findFirst: (...args: unknown[]) => mockPortalMemberFindFirst(...args),
      create: (...args: unknown[]) => mockPortalMemberCreate(...args),
      update: (...args: unknown[]) => mockPortalMemberUpdate(...args),
      count: vi.fn().mockResolvedValue(12),
      findMany: vi.fn().mockResolvedValue([]),
    },
    courseProduct: {
      findMany: (...args: unknown[]) => mockCourseProductFindMany(...args),
      findUnique: (...args: unknown[]) => mockCourseProductFindUnique(...args),
      create: (...args: unknown[]) => mockCourseProductCreate(...args),
      count: vi.fn().mockResolvedValue(3),
    },
    courseCategory: {
      create: (...args: unknown[]) => mockCourseCategoryCreate(...args),
    },
    courseLesson: {
      create: (...args: unknown[]) => mockCourseLessonCreate(...args),
    },
    courseOffer: {
      findMany: (...args: unknown[]) => mockOfferFindMany(...args),
      findUnique: (...args: unknown[]) => mockOfferFindUnique(...args),
      create: (...args: unknown[]) => mockOfferCreate(...args),
    },
    communityGroup: {
      findMany: (...args: unknown[]) => mockCommunityGroupFindMany(...args),
      findUnique: (...args: unknown[]) => mockCommunityGroupFindUnique(...args),
      create: (...args: unknown[]) => mockCommunityGroupCreate(...args),
      count: vi.fn().mockResolvedValue(2),
    },
    communityMember: {
      create: vi.fn().mockResolvedValue({ id: 'cm_1', role: 'OWNER' }),
    },
    credentialTemplate: {
      findMany: (...args: unknown[]) => mockTemplateFindMany(...args),
      findFirst: vi.fn().mockResolvedValue({ id: 'tpl_1', title: 'Certificat Pro', course: null }),
      create: (...args: unknown[]) => mockTemplateCreate(...args),
    },
    issuedCredential: {
      create: (...args: unknown[]) => mockIssuedCreate(...args),
      count: vi.fn().mockResolvedValue(5),
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

describe('Memberships LMS 2.0 API & Multi-Tenant Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user_123',
      organizationId: 'org_abidjan',
    });
  });

  it('GET /api/syncrolum/memberships/portal auto-provisions configuration and isolates by tenant', async () => {
    mockPortalFindUnique.mockResolvedValueOnce(null);
    mockPortalCreate.mockResolvedValueOnce({
      id: 'cfg_1',
      organizationId: 'org_abidjan',
      portalSlug: 'org-abidjan',
      portalName: 'Académie Abidjan',
      primaryColor: '#0d9488',
      secondaryColor: '#0f766e',
      chatWidgetEnabled: true,
      defaultLanguage: 'fr',
    });

    const { GET } = await import('../portal/route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/memberships/portal');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.config.portalName).toBe('Académie Abidjan');
    expect(data.stats.totalMembers).toBe(12);
    expect(mockPortalCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_abidjan',
          primaryColor: '#0d9488',
        }),
      }),
    );
  });

  it('POST /api/syncrolum/memberships/portal/magic-link generates secure login token', async () => {
    mockPortalMemberFindUnique.mockResolvedValueOnce(null);
    mockPortalMemberCreate.mockResolvedValueOnce({
      id: 'pm_1',
      organizationId: 'org_abidjan',
      email: 'apprenant@syncrolum.ci',
      status: 'ACTIVE',
    });
    mockPortalFindUnique.mockResolvedValueOnce({
      portalSlug: 'org-abidjan',
    });

    const { POST } = await import('../portal/magic-link/route');
    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/memberships/portal/magic-link',
      {
        method: 'POST',
        body: JSON.stringify({ email: 'apprenant@syncrolum.ci' }),
      },
    );
    const res = await POST(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.magicLink).toContain('/portal/org-abidjan/login?token=');
  });

  it('POST /api/syncrolum/memberships/products creates a sprint blueprint course', async () => {
    mockCourseProductFindUnique.mockResolvedValueOnce(null);
    mockCourseProductCreate.mockResolvedValueOnce({
      id: 'cp_sprint',
      organizationId: 'org_abidjan',
      title: 'Sprint 48h Débutant',
      slug: 'sprint-48h-debutant',
      themeLayout: 'CLASSIC',
      published: false,
    });
    mockCourseCategoryCreate.mockResolvedValueOnce({ id: 'cat_1', title: 'Sprint Intensif 48h' });
    mockCourseLessonCreate.mockResolvedValue({ id: 'les_1', title: '1. Clarté d’action' });

    const { POST } = await import('../products/route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/memberships/products', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Sprint 48h Débutant',
        blueprint: 'sprint',
      }),
    });
    const res = await POST(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.product.slug).toBe('sprint-48h-debutant');
    expect(mockCourseCategoryCreate).toHaveBeenCalled();
    expect(mockCourseLessonCreate).toHaveBeenCalled();
  });

  it('POST /api/syncrolum/memberships/communities creates group with 4 default channels', async () => {
    mockCommunityGroupFindUnique.mockResolvedValueOnce(null);
    mockCommunityGroupCreate.mockResolvedValueOnce({
      id: 'grp_1',
      organizationId: 'org_abidjan',
      name: 'Leaders CI',
      slug: 'leaders-ci',
      channels: [
        { id: 'ch_1', name: 'Général', type: 'DISCUSSION' },
        { id: 'ch_2', name: 'Ressources & Cours', type: 'LEARNING' },
        { id: 'ch_3', name: 'Événements & Lives', type: 'EVENTS' },
        { id: 'ch_4', name: 'Chat Libre', type: 'CHAT' },
      ],
    });
    mockPortalMemberFindFirst.mockResolvedValueOnce(null);
    mockPortalMemberCreate.mockResolvedValueOnce({ id: 'pm_admin', email: 'admin@syncrolum.ci' });

    const { POST } = await import('../communities/route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/memberships/communities', {
      method: 'POST',
      body: JSON.stringify({ name: 'Leaders CI' }),
    });
    const res = await POST(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.group.channels).toHaveLength(4);
  });
});
