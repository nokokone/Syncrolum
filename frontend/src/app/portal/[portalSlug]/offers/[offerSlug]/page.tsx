import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { OfferCheckoutClient } from './OfferCheckoutClient';

export default async function PublicOfferCheckoutPage({
  params,
}: {
  params: Promise<{ portalSlug: string; offerSlug: string }>;
}) {
  const { portalSlug, offerSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
    include: {
      organization: { select: { id: true, name: true } },
    },
  });

  if (!config) {
    notFound();
  }

  const offer = await prisma.courseOffer.findFirst({
    where: {
      organizationId: config.organizationId,
      OR: [{ slug: offerSlug }, { id: offerSlug }],
      published: true,
    },
    include: {
      products: {
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              description: true,
              thumbnailUrl: true,
              _count: { select: { lessons: true } },
            },
          },
        },
      },
      upsells: {
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!offer) {
    notFound();
  }

  return (
    <OfferCheckoutClient
      portalSlug={portalSlug}
      portalName={config.portalName}
      offer={{
        id: offer.id,
        title: offer.title,
        slug: offer.slug,
        description: offer.description,
        pricingType: offer.pricingType,
        price: offer.price,
        currency: offer.currency,
        customPriceDisplay: offer.customPriceDisplay,
        checkoutPosterUrl: offer.checkoutPosterUrl,
        checkoutLogoUrl: offer.checkoutLogoUrl,
        requirePhone: offer.requirePhone,
        requireAddress: offer.requireAddress,
        termsType: offer.termsType,
        customTermsText: offer.customTermsText,
        products: offer.products.map((p) => ({
          id: p.course.id,
          title: p.course.title,
          description: p.course.description,
          thumbnailUrl: p.course.thumbnailUrl,
          lessonsCount: p.course._count.lessons,
        })),
        upsells: offer.upsells.map((u) => ({
          id: u.id,
          title: u.title,
          description: u.description,
          price: u.price,
          currency: u.currency,
          targetProductTitle: u.targetProductTitle,
        })),
      }}
    />
  );
}
