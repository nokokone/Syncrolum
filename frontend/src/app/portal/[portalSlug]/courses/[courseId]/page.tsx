import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { CourseReaderClient } from './CourseReaderClient';

export default async function PublicCourseReaderPage({
  params,
}: {
  params: Promise<{ portalSlug: string; courseId: string }>;
}) {
  const { portalSlug, courseId } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
    include: {
      organization: {
        select: { id: true, name: true },
      },
    },
  });

  if (!config) {
    notFound();
  }

  const course = await prisma.courseProduct.findFirst({
    where: {
      id: courseId,
      organizationId: config.organizationId,
      published: true,
    },
    include: {
      categories: {
        orderBy: { order: 'asc' },
        include: {
          lessons: {
            where: { published: true },
            orderBy: { order: 'asc' },
          },
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  // Initial comments for the course lessons
  const comments = await prisma.courseComment.findMany({
    where: {
      lesson: { courseId: course.id },
      status: 'APPROVED',
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: {
      member: { select: { fullName: true, email: true, avatarUrl: true } },
      lesson: { select: { id: true, title: true } },
    },
  });

  return (
    <CourseReaderClient
      portalSlug={portalSlug}
      portalName={config.portalName}
      course={{
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description,
        thumbnailUrl: course.thumbnailUrl,
        instructorName: course.instructorName,
        instructorBio: course.instructorBio,
        categories: course.categories.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          order: c.order,
          lessons: c.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            slug: l.slug,
            order: l.order,
            contentType: l.contentType,
            videoUrl: l.videoUrl,
            audioUrl: l.audioUrl,
            bodyHtml: l.bodyHtml,
            assessmentJson: l.assessmentJson,
          })),
        })),
      }}
      initialComments={comments.map((cm) => ({
        id: cm.id,
        lessonId: cm.lessonId,
        body: cm.body,
        createdAt: cm.createdAt.toISOString(),
        authorName: cm.member?.fullName || cm.member?.email?.split('@')[0] || 'Apprenant',
        lessonTitle: cm.lesson?.title,
      }))}
    />
  );
}
