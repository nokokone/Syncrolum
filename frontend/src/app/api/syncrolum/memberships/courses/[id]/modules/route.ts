export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const CreateModuleSchema = z.object({
  title: z.string().trim().min(1).max(120),
  position: z.number().int().min(0).optional(),
});

const UpdateModuleSchema = z.object({
  moduleId: z.string().optional(),
  title: z.string().trim().min(1).max(120).optional(),
  position: z.number().int().min(0).optional(),
  modules: z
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
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const course = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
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

    const parsed = CreateModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Données de module invalides.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    let position = parsed.data.position;
    if (position === undefined) {
      const highest = await prisma.courseModule.findFirst({
        where: { courseId: course.id },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      position = highest ? highest.position + 1 : 0;
    }

    const newModule = await prisma.courseModule.create({
      data: {
        courseId: course.id,
        title: parsed.data.title,
        position,
      },
      include: {
        lessons: true,
      },
    });

    return NextResponse.json({ module: newModule }, { status: 201 });
  });
}

export async function PATCH(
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
      select: { id: true },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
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

    const parsed = UpdateModuleSchema.safeParse(body);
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
    if (parsed.data.modules && parsed.data.modules.length > 0) {
      await prisma.$transaction(
        parsed.data.modules.map((m) =>
          prisma.courseModule.updateMany({
            where: { id: m.id, courseId: course.id },
            data: { position: m.position },
          }),
        ),
      );
      return NextResponse.json({ ok: true });
    }

    // Mise à jour d'un module unique
    if (!parsed.data.moduleId) {
      return NextResponse.json(
        { error: 'MODULE_ID_REQUIRED', message: 'Identifiant du module requis.' },
        { status: 400 },
      );
    }

    const updated = await prisma.courseModule.update({
      where: { id: parsed.data.moduleId },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.position !== undefined ? { position: parsed.data.position } : {}),
      },
    });

    return NextResponse.json({ module: updated });
  });
}

export async function DELETE(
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
      select: { id: true },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    const url = new URL(req.url);
    let moduleId = url.searchParams.get('moduleId');

    if (!moduleId) {
      try {
        const body = (await req.json()) as { moduleId?: string };
        moduleId = body?.moduleId || null;
      } catch {
        // Ignorer
      }
    }

    if (!moduleId) {
      return NextResponse.json(
        { error: 'MODULE_ID_REQUIRED', message: 'Identifiant du module manquant.' },
        { status: 400 },
      );
    }

    await prisma.courseModule.deleteMany({
      where: { id: moduleId, courseId: course.id },
    });

    return NextResponse.json({ ok: true });
  });
}
