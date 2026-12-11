// GET /api/public/portal/[portalSlug] — Public Client Portal Data
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ portalSlug: string }> },
): Promise<Response> {
  const { portalSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  if (!config) {
    return NextResponse.json({ error: 'Portail introuvable.' }, { status: 404 });
  }

  const [courses, communities, offers] = await Promise.all([
    prisma.courseProduct.findMany({
      where: { organizationId: config.organizationId, published: true },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        thumbnailUrl: true,
        instructorName: true,
        instructorAvatar: true,
        _count: { select: { lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.communityGroup.findMany({
      where: { organizationId: config.organizationId, isPublic: true },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        coverImageUrl: true,
        faviconUrl: true,
        _count: { select: { members: true, posts: true } },
      },
    }),
    prisma.courseOffer.findMany({
      where: { organizationId: config.organizationId, published: true },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        price: true,
        currency: true,
        pricingType: true,
        customPriceDisplay: true,
        checkoutPosterUrl: true,
      },
    }),
  ]);

  return NextResponse.json({
    portal: {
      name: config.portalName,
      description: config.description,
      primaryColor: config.primaryColor,
      secondaryColor: config.secondaryColor,
      logoUrl: config.logoUrl,
      faviconUrl: config.faviconUrl,
      defaultLanguage: config.defaultLanguage,
      chatWidgetEnabled: config.chatWidgetEnabled,
      permissions: config.appPermissionsJson,
    },
    organization: config.organization,
    courses,
    communities,
    offers,
  });
}
