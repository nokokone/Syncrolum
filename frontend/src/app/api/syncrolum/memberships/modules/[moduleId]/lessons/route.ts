export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const CreateLessonSchema = z.object({
  title: z.string().trim().min(1).max(150),
  position: z.number().int().min(0).optional(),
  videoProvider: z.enum(['YOUTUBE', 'VIMEO', 'CLOUDINARY', 'BUNNY']).default('YOUTUBE'),
  videoUrl: z.string().url().optional().or(z.literal('')),
  durationSec: z.number().int().min(0).default(0),
  contentMd: z.string().max(20000).optional(),
  attachmentUrl: z.string().url().optional().or(z.literal('')),
  isFreePreview: z.boolean().default(false),
});

const UpdateLessonSchema = z.object({
  lessonId: z.string().optional(),
  title: z.string().trim().min(1).max(150).optional(),
  position: z.number().int().min(0).optional(),
  videoProvider: z.enum(['YOUTUBE', 'VIMEO', 'CLOUDINARY', 'BUNNY']).optional(),
  videoUrl: z.string().url().optional().or(z.literal('')),
  durationSec: z.number().int().min(0).optional(),
  contentMd: z.string().max(20000).optional(),
  attachmentUrl: z.string().url().optional().or(z.literal('')),
  isFreePreview: z.boolean().optional(),
  lessons: z
    .array(
      z.object({
        id: z.string(),
        position: z.number().int().min(0),
      }),
    )
    .optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ moduleId: string }> },
): Promise<Response> {
  const { moduleId } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const moduleRecord = await prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        course: { organizationId: auth.organizationId },
      },
      select: { id: true },
    });

    if (!moduleRecord) {
      return NextResponse.json(
        { error: 'MODULE_NOT_FOUND', message: 'Module introuvable dans cette organisation.' },
        { status: 404 },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = CreateLessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Données de leçon invalides.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    let position = parsed.data.position;
    if (position === undefined) {
      const highest = await prisma.lesson.findFirst({
        where: { moduleId: moduleRecord.id },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      position = highest ? highest.position + 1 : 0;
    }

    const lesson = await prisma.lesson.create({
      data: {
        moduleId: moduleRecord.id,
        title: parsed.data.title,
        position,
        videoProvider: parsed.data.videoProvider,
        videoUrl: parsed.data.videoUrl || null,
        durationSec: parsed.data.durationSec,
        contentMd: parsed.data.contentMd || null,
        attachmentUrl: parsed.data.attachmentUrl || null,
        isFreePreview: parsed.data.isFreePreview,
      },
    });

    return NextResponse.json({ lesson }, { status: 201 });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ moduleId: string }> },
): Promise<Response> {
  const { moduleId } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const moduleRecord = await prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        course: { organizationId: auth.organizationId },
      },
      select: { id: true },
    });

    if (!moduleRecord) {
      return NextResponse.json(
        { error: 'MODULE_NOT_FOUND', message: 'Module introuvable dans cette organisation.' },
        { status: 404 },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = UpdateLessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Données de mise à jour invalides.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    // Réordonnancement en bloc
    if (parsed.data.lessons && parsed.data.lessons.length > 0) {
      await prisma.$transaction(
        parsed.data.lessons.map((l) =>
          prisma.lesson.updateMany({
            where: { id: l.id, moduleId: moduleRecord.id },
            data: { position: l.position },
          }),
        ),
      );
      return NextResponse.json({ ok: true });
    }

    if (!parsed.data.lessonId) {
      return NextResponse.json(
        { error: 'LESSON_ID_REQUIRED', message: 'Identifiant de leçon manquant.' },
        { status: 400 },
      );
    }

    const updated = await prisma.lesson.update({
      where: { id: parsed.data.lessonId },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.position !== undefined ? { position: parsed.data.position } : {}),
        ...(parsed.data.videoProvider !== undefined
          ? { videoProvider: parsed.data.videoProvider }
          : {}),
        ...(parsed.data.videoUrl !== undefined ? { videoUrl: parsed.data.videoUrl || null } : {}),
        ...(parsed.data.durationSec !== undefined ? { durationSec: parsed.data.durationSec } : {}),
        ...(parsed.data.contentMd !== undefined ? { contentMd: parsed.data.contentMd } : {}),
        ...(parsed.data.attachmentUrl !== undefined
          ? { attachmentUrl: parsed.data.attachmentUrl || null }
          : {}),
        ...(parsed.data.isFreePreview !== undefined
          ? { isFreePreview: parsed.data.isFreePreview }
          : {}),
      },
    });

    return NextResponse.json({ lesson: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ moduleId: string }> },
): Promise<Response> {
  const { moduleId } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const moduleRecord = await prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        course: { organizationId: auth.organizationId },
      },
      select: { id: true },
    });

    if (!moduleRecord) {
      return NextResponse.json(
        { error: 'MODULE_NOT_FOUND', message: 'Module introuvable dans cette organisation.' },
        { status: 404 },
      );
    }

    const url = new URL(req.url);
    let lessonId = url.searchParams.get('lessonId');

    if (!lessonId) {
      try {
        const body = (await req.json()) as { lessonId?: string };
        lessonId = body?.lessonId || null;
      } catch {
        // Ignorer
      }
    }

    if (!lessonId) {
      return NextResponse.json(
        { error: 'LESSON_ID_REQUIRED', message: 'Identifiant de leçon manquant.' },
        { status: 400 },
      );
    }

    await prisma.lesson.deleteMany({
      where: { id: lessonId, moduleId: moduleRecord.id },
    });

    return NextResponse.json({ ok: true });
  });
}
