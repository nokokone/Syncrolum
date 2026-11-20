import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockCourseFindMany = vi.fn();
const mockCourseFindUnique = vi.fn();
const mockCourseCreate = vi.fn();
const mockCourseFindFirst = vi.fn();
const mockCourseUpdate = vi.fn();
const mockCourseDelete = vi.fn();

vi.mock('../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    course: {
      findMany: (...args: unknown[]) => mockCourseFindMany(...args),
      findUnique: (...args: unknown[]) => mockCourseFindUnique(...args),
      findFirst: (...args: unknown[]) => mockCourseFindFirst(...args),
      create: (...args: unknown[]) => mockCourseCreate(...args),
      update: (...args: unknown[]) => mockCourseUpdate(...args),
      delete: (...args: unknown[]) => mockCourseDelete(...args),
    },
  },
}));

describe('Memberships API Multi-Tenant Isolation', () => {
  beforeEach(() => {
    mockRequireUserAndOrg.mockReset();
    mockCourseFindMany.mockReset();
    mockCourseFindUnique.mockReset();
    mockCourseFindFirst.mockReset();
    mockCourseCreate.mockReset();
    mockCourseUpdate.mockReset();
    mockCourseDelete.mockReset();
  });

  it('GET /api/syncrolum/memberships/courses scopes queries strictly to the caller organizationId', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_abidjan',
      organizationId: 'org_abidjan_123',
    });

    mockCourseFindMany.mockResolvedValueOnce([
      {
        id: 'crs_1',
        slug: 'plan-48h',
        title: 'Plan 48h Débutant',
        description: 'Formation démarrage',
        thumbnailUrl: null,
        accessType: 'FREE',
        priceXof: 0,
        requiredTag: null,
        isPublished: true,
        createdAt: new Date('2026-11-20T00:00:00Z'),
        updatedAt: new Date('2026-11-20T00:00:00Z'),
        modules: [{ id: 'mod_1', _count: { lessons: 3 } }],
        _count: { enrollments: 12 },
      },
    ]);

    const { GET } = await import('./courses/route');
    const req = new NextRequest('http://localhost/api/syncrolum/memberships/courses');

    const res = await GET(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.courses).toHaveLength(1);
    expect(data.courses[0].slug).toBe('plan-48h');
    expect(data.courses[0].lessonCount).toBe(3);
    expect(data.courses[0].enrollmentCount).toBe(12);

    expect(mockCourseFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: 'org_abidjan_123' },
      }),
    );
  });

  it('POST /api/syncrolum/memberships/courses generates a clean slug and persists course for caller org', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_abidjan',
      organizationId: 'org_abidjan_123',
    });

    mockCourseFindUnique.mockResolvedValueOnce(null); // Slug unique
    mockCourseCreate.mockResolvedValueOnce({
      id: 'crs_new_1',
      organizationId: 'org_abidjan_123',
      slug: 'pack-duplication-elite',
      title: 'Pack Duplication Élite',
      accessType: 'FREE',
      priceXof: 0,
      isPublished: true,
    });

    const { POST } = await import('./courses/route');
    const req = new NextRequest('http://localhost/api/syncrolum/memberships/courses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Pack Duplication Élite',
        accessType: 'FREE',
        isPublished: true,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.course.slug).toBe('pack-duplication-elite');

    expect(mockCourseCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_abidjan_123',
          title: 'Pack Duplication Élite',
          slug: 'pack-duplication-elite',
        }),
      }),
    );
  });

  it('PATCH /api/syncrolum/memberships/courses/[id] rejects with 404 when course does not belong to org', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_other',
      organizationId: 'org_dakar_456',
    });

    mockCourseFindFirst.mockResolvedValueOnce(null); // Course belongs to Org A, not Org B

    const { PATCH } = await import('./courses/[id]/route');
    const req = new NextRequest('http://localhost/api/syncrolum/memberships/courses/crs_1', {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Nouveau Titre Piraté' }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'crs_1' }) });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('NOT_FOUND');
    expect(mockCourseUpdate).not.toHaveBeenCalled();
  });
});
