export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { KnowledgeIngestionService } from '@/lib/syncrolum/ai/rag-ingestion';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const course = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    const lessons = course.modules.flatMap((m) =>
      m.lessons.map((l) => ({
        moduleId: m.id,
        moduleTitle: m.title,
        lessonId: l.id,
        lessonTitle: l.title,
        contentMd: l.contentMd || '',
        videoUrl: l.videoUrl || '',
      })),
    );

    // Concaténation structurée du savoir du cours
    const fullTextContent = [
      `# Formation : ${course.title}`,
      course.description ? `Description : ${course.description}\n` : '',
      ...course.modules.map((m) => {
        const moduleLessons = m.lessons
          .map(
            (l) =>
              `### Leçon : ${l.title}\n${l.contentMd ? l.contentMd : '(Vidéo explicative : ' + (l.videoUrl || 'Lien fourni') + ')'}`,
          )
          .join('\n\n');
        return `## Module : ${m.title}\n\n${moduleLessons}`;
      }),
    ].join('\n\n');

    // 1. Émission d'un événement atomique OutboxEvent
    await prisma.outboxEvent.create({
      data: {
        kind: 'KNOWLEDGE_INGESTION_REQUESTED',
        payload: {
          organizationId: auth.organizationId,
          courseId: course.id,
          title: course.title,
          lessonCount: lessons.length,
          sourceType: 'COURSE',
        },
        status: 'PENDING',
      },
    });

    // 2. Indexation RAG directe via KnowledgeIngestionService
    const docTitle = `Formation : ${course.title}`;
    try {
      await KnowledgeIngestionService.ingestDocument(
        auth.organizationId,
        docTitle,
        fullTextContent,
        {
          type: 'TXT',
          sourceType: 'API',
          sourceUrl: `/app/memberships?courseId=${course.id}`,
        },
      );
    } catch {
      // Ignorer l'erreur d'embedding direct car l'événement OutboxEvent garantit le traitement asynchrone
    }

    return NextResponse.json({
      ok: true,
      message: `La formation « ${course.title} » (${lessons.length} leçons) a été poussée dans l'IA pour indexation RAG.`,
      lessonCount: lessons.length,
    });
  });
}
