import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockEnrollmentFindFirst = vi.fn();
const mockEnrollmentUpdate = vi.fn();
const mockLessonFindFirst = vi.fn();
const mockLessonCount = vi.fn();
const mockLessonFindMany = vi.fn();
const mockLessonProgressUpsert = vi.fn();
const mockLessonProgressCount = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    courseEnrollment: {
      findFirst: (...args: unknown[]) => mockEnrollmentFindFirst(...args),
      update: (...args: unknown[]) => mockEnrollmentUpdate(...args),
    },
    lesson: {
      findFirst: (...args: unknown[]) => mockLessonFindFirst(...args),
      count: (...args: unknown[]) => mockLessonCount(...args),
      findMany: (...args: unknown[]) => mockLessonFindMany(...args),
    },
    lessonProgress: {
      upsert: (...args: unknown[]) => mockLessonProgressUpsert(...args),
      count: (...args: unknown[]) => mockLessonProgressCount(...args),
    },
  },
}));

vi.mock('@/lib/server/memberships/learner-auth', () => ({
  createLearnerToken: vi.fn(async () => 'mock_jwt_token_123'),
  setLearnerCookieOnResponse: vi.fn(),
  getLearnerSessionFromRequest: vi.fn(async () => null),
}));

describe('Public Learner APIs', () => {
  beforeEach(() => {
    mockEnrollmentFindFirst.mockReset();
    mockEnrollmentUpdate.mockReset();
    mockLessonFindFirst.mockReset();
    mockLessonCount.mockReset();
    mockLessonFindMany.mockReset();
    mockLessonProgressUpsert.mockReset();
    mockLessonProgressCount.mockReset();
  });

  describe('POST /api/public/memberships/session', () => {
    it('rejects with 401 when token is invalid or does not exist', async () => {
      mockEnrollmentFindFirst.mockResolvedValueOnce(null);

      const { POST } = await import('./session/route');
      const req = new NextRequest('http://localhost/api/public/memberships/session', {
        method: 'POST',
        body: JSON.stringify({ token: 'unknown_token_xyz' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe('INVALID_TOKEN');
    });

    it('rejects with 403 when enrollment status is REVOKED', async () => {
      mockEnrollmentFindFirst.mockResolvedValueOnce({
        id: 'enr_1',
        accessToken: 'revoked_token',
        status: 'REVOKED',
        course: { title: 'Plan 48h', slug: 'plan-48h', organization: { slug: 'elite-abidjan' } },
        contact: { firstName: 'Kouame', lastName: 'Jean' },
      });

      const { POST } = await import('./session/route');
      const req = new NextRequest('http://localhost/api/public/memberships/session', {
        method: 'POST',
        body: JSON.stringify({ token: 'revoked_token' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toBe('ACCESS_REVOKED');
    });

    it('accepts valid active token, returns enrollment info and signs session', async () => {
      mockEnrollmentFindFirst.mockResolvedValueOnce({
        id: 'enr_1',
        accessToken: 'valid_token_123',
        status: 'ACTIVE',
        contactId: 'ct_1',
        courseId: 'crs_1',
        organizationId: 'org_1',
        course: { title: 'Plan 48h', slug: 'plan-48h', organization: { slug: 'elite-abidjan' } },
        contact: { firstName: 'Kouame', lastName: 'Jean' },
      });

      const { POST } = await import('./session/route');
      const req = new NextRequest('http://localhost/api/public/memberships/session', {
        method: 'POST',
        body: JSON.stringify({ token: 'valid_token_123' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.enrollment.contactName).toBe('Kouame Jean');
      expect(data.enrollment.courseTitle).toBe('Plan 48h');
    });
  });

  describe('POST /api/public/memberships/progress', () => {
    it('marks lesson as completed and flips course to COMPLETED when 100% of lessons are finished', async () => {
      // 1. Enrollment lookup via token
      mockEnrollmentFindFirst.mockResolvedValueOnce({
        id: 'enr_1',
        accessToken: 'valid_token_123',
        status: 'ACTIVE',
        contactId: 'ct_1',
        courseId: 'crs_1',
        organizationId: 'org_1',
      });

      // 2. Lesson lookup
      mockLessonFindFirst.mockResolvedValueOnce({
        id: 'lsn_last',
        moduleId: 'mod_1',
      });

      // 3. LessonProgress upsert
      mockLessonProgressUpsert.mockResolvedValueOnce({
        id: 'prog_1',
        completed: true,
      });

      // 4. Course lessons count & progress count (2 out of 2)
      mockLessonCount.mockResolvedValueOnce(2);
      mockLessonFindMany.mockResolvedValueOnce([{ id: 'lsn_1' }, { id: 'lsn_last' }]);
      mockLessonProgressCount.mockResolvedValueOnce(2); // 2/2 completed!

      const { POST } = await import('./progress/route');
      const req = new NextRequest('http://localhost/api/public/memberships/progress', {
        method: 'POST',
        body: JSON.stringify({
          token: 'valid_token_123',
          lessonId: 'lsn_last',
          completed: true,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.completed).toBe(true);
      expect(data.courseCompleted).toBe(true);
      expect(data.progressPercent).toBe(100);

      // Verify course enrollment status flipped to COMPLETED
      expect(mockEnrollmentUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'enr_1' },
          data: expect.objectContaining({
            status: 'COMPLETED',
          }),
        }),
      );
    });
  });
});
