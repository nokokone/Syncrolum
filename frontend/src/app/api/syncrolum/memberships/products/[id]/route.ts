// GET, PATCH, DELETE /api/syncrolum/memberships/products/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateProductSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().nullable().optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  themeLayout: z.enum(['CLASSIC', 'NEW_YORK', 'NEUE', 'NEO_CLASSIC']).optional(),
  instructorName: z.string().trim().nullable().optional(),
  instructorBio: z.string().trim().nullable().optional(),
  instructorAvatar: z.string().trim().nullable().optional(),
  thumbnailUrl: z.string().trim().nullable().optional(),
  bannerUrl: z.string().trim().nullable().optional(),
  published: z.boolean().optional(),
  communityGroupId: z.string().trim().nullable().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const product = await prisma.courseProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        categories: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
              include: {
                _count: { select: { comments: true, progresses: true } },
              },
            },
            subCategories: {
              orderBy: { order: 'asc' },
              include: {
                lessons: {
                  orderBy: { order: 'asc' },
                  include: {
                    _count: { select: { comments: true, progresses: true } },
                  },
                },
              },
            },
          },
        },
        offers: {
          include: {
            offer: {
              select: {
                id: true,
                title: true,
                slug: true,
                price: true,
                currency: true,
                published: true,
              },
            },
          },
        },
        communityGroup: true,
        credentialTemplates: true,
        _count: {
          select: {
            lessons: true,
            progresses: true,
          },
        },
      },
    });

    if (!product) {
      return jsonError('Formation introuvable.', 404);
    }

    // Récupérer les commentaires récents de toutes les leçons de ce cours
    const comments = await prisma.courseComment.findMany({
      where: {
        lesson: { courseId: product.id },
      },
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        lesson: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({ product, comments });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateProductSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.message, 400);
    }

    const existing = await prisma.courseProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('Formation introuvable.', 404);
    }

    const updated = await prisma.courseProduct.update({
      where: { id },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.slug ? { slug: parsed.data.slug } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.themeLayout ? { themeLayout: parsed.data.themeLayout } : {}),
        ...(parsed.data.instructorName !== undefined
          ? { instructorName: parsed.data.instructorName }
          : {}),
        ...(parsed.data.instructorBio !== undefined
          ? { instructorBio: parsed.data.instructorBio }
          : {}),
        ...(parsed.data.instructorAvatar !== undefined
          ? { instructorAvatar: parsed.data.instructorAvatar }
          : {}),
        ...(parsed.data.thumbnailUrl !== undefined
          ? { thumbnailUrl: parsed.data.thumbnailUrl }
          : {}),
        ...(parsed.data.bannerUrl !== undefined ? { bannerUrl: parsed.data.bannerUrl } : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
        ...(parsed.data.communityGroupId !== undefined
          ? { communityGroupId: parsed.data.communityGroupId }
          : {}),
      },
    });

    return NextResponse.json({ success: true, product: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.courseProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('Formation introuvable.', 404);
    }

    await prisma.courseProduct.delete({ where: { id } });
    return NextResponse.json({ success: true, deletedId: id });
  });
}
