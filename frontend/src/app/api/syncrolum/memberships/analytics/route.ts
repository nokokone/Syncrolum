// GET /api/syncrolum/memberships/analytics — LMS Analytics & Performance
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [
      totalMembers,
      coursesCount,
      lessonsCount,
      totalProgress,
      completedProgress,
      offers,
      coursesWithStats,
      recentCertificates,
    ] = await Promise.all([
      prisma.portalMember.count({ where: { organizationId: auth.organizationId } }),
      prisma.courseProduct.count({ where: { organizationId: auth.organizationId } }),
      prisma.courseLesson.count({ where: { course: { organizationId: auth.organizationId } } }),
      prisma.courseProgress.count({ where: { course: { organizationId: auth.organizationId } } }),
      prisma.courseProgress.count({
        where: { course: { organizationId: auth.organizationId }, completed: true },
      }),
      prisma.courseOffer.findMany({
        where: { organizationId: auth.organizationId },
        select: { id: true, title: true, price: true, currency: true, pricingType: true },
      }),
      prisma.courseProduct.findMany({
        where: { organizationId: auth.organizationId },
        select: {
          id: true,
          title: true,
          slug: true,
          thumbnailUrl: true,
          published: true,
          _count: {
            select: {
              lessons: true,
              progresses: true,
            },
          },
        },
        take: 5,
      }),
      prisma.issuedCredential.findMany({
        where: { organizationId: auth.organizationId },
        select: {
          id: true,
          recipientName: true,
          courseTitle: true,
          verificationCode: true,
          issuedAt: true,
          template: { select: { title: true, type: true } },
        },
        orderBy: { issuedAt: 'desc' },
        take: 5,
      }),
    ]);

    const completionRate =
      totalProgress > 0 ? Math.round((completedProgress / totalProgress) * 100) : 0;

    return NextResponse.json({
      summary: {
        totalMembers,
        coursesCount,
        lessonsCount,
        completionRate,
        completedLessons: completedProgress,
        totalProgressRecords: totalProgress,
        offersCount: offers.length,
      },
      topCourses: coursesWithStats,
      recentCertificates,
    });
  });
}
