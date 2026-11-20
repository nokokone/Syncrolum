export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { slugify } from '@/lib/syncrolum/memberships/utils';

const CreateCourseSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(2000).optional(),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  accessType: z.enum(['FREE', 'PAID', 'TAG_GATED']).default('FREE'),
  priceXof: z.number().int().min(0).default(0),
  requiredTag: z.string().trim().max(50).optional(),
  isPublished: z.boolean().default(false),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const courses = await prisma.course.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        modules: {
          select: {
            id: true,
            _count: { select: { lessons: true } },
          },
        },
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = courses.map((c) => {
      const totalLessons = c.modules.reduce((acc, m) => acc + m._count.lessons, 0);
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        thumbnailUrl: c.thumbnailUrl,
        accessType: c.accessType,
        priceXof: c.priceXof,
        requiredTag: c.requiredTag,
        isPublished: c.isPublished,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
        moduleCount: c.modules.length,
        lessonCount: totalLessons,
        enrollmentCount: c._count.enrollments,
      };
    });

    return NextResponse.json({ courses: enriched });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = CreateCourseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Données de formation invalides.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const baseSlug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.title);
    let finalSlug = baseSlug;
    let suffix = 2;

    while (
      await prisma.course.findUnique({
        where: {
          organizationId_slug: {
            organizationId: auth.organizationId,
            slug: finalSlug,
          },
        },
      })
    ) {
      finalSlug = `${baseSlug}-${suffix}`;
      suffix++;
    }

    const course = await prisma.course.create({
      data: {
        organizationId: auth.organizationId,
        slug: finalSlug,
        title: parsed.data.title,
        description: parsed.data.description || null,
        thumbnailUrl: parsed.data.thumbnailUrl || null,
        accessType: parsed.data.accessType,
        priceXof: parsed.data.priceXof,
        requiredTag: parsed.data.requiredTag || null,
        isPublished: parsed.data.isPublished,
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  });
}
