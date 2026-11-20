export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { slugify } from '@/lib/syncrolum/memberships/utils';

const UpdateCourseSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(2000).optional(),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  accessType: z.enum(['FREE', 'PAID', 'TAG_GATED']).optional(),
  priceXof: z.number().int().min(0).optional(),
  requiredTag: z.string().trim().max(50).nullable().optional(),
  isPublished: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const course = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        organization: {
          select: { id: true, name: true, slug: true },
        },
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
            },
          },
        },
        _count: {
          select: { enrollments: true },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    return NextResponse.json({ course });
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

    const existing = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, slug: true },
    });

    if (!existing) {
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

    const parsed = UpdateCourseSchema.safeParse(body);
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

    let finalSlug: string | undefined = undefined;
    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const base = slugify(parsed.data.slug);
      finalSlug = base;
      let suffix = 2;
      while (
        await prisma.course.findFirst({
          where: {
            organizationId: auth.organizationId,
            slug: finalSlug,
            NOT: { id: existing.id },
          },
        })
      ) {
        finalSlug = `${base}-${suffix}`;
        suffix++;
      }
    }

    const updated = await prisma.course.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(finalSlug ? { slug: finalSlug } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.thumbnailUrl !== undefined
          ? { thumbnailUrl: parsed.data.thumbnailUrl || null }
          : {}),
        ...(parsed.data.accessType !== undefined ? { accessType: parsed.data.accessType } : {}),
        ...(parsed.data.priceXof !== undefined ? { priceXof: parsed.data.priceXof } : {}),
        ...(parsed.data.requiredTag !== undefined ? { requiredTag: parsed.data.requiredTag } : {}),
        ...(parsed.data.isPublished !== undefined ? { isPublished: parsed.data.isPublished } : {}),
      },
    });

    return NextResponse.json({ course: updated });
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

    const existing = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    await prisma.course.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ ok: true });
  });
}
