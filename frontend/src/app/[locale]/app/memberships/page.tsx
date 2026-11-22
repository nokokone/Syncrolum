import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { MembershipsHubClient } from '@/components/memberships/MembershipsHubClient';

export default async function MembershipsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // 1. Récupérer ou créer la configuration par défaut du portail client
  let portalConfig = await prisma.clientPortalConfig.findUnique({
    where: { organizationId: org.id },
  });

  if (!portalConfig) {
    const slugBase = (org.slug || `org-${org.id.slice(0, 8)}`).toLowerCase();
    portalConfig = await prisma.clientPortalConfig.create({
      data: {
        organizationId: org.id,
        portalSlug: slugBase,
        portalName: (org.name ? org.name.slice(0, 20) : 'Académie Membres'),
        description: 'Espace de formation et communauté exclusive',
        primaryColor: '#0d9488',
        secondaryColor: '#0f766e',
        defaultLanguage: 'fr',
        chatWidgetEnabled: true,
      },
    });
  }

  // 2. Récupérer les stats et entités en parallèle
  const [
    totalMembers,
    activeMembers,
    coursesCount,
    communitiesCount,
    certificatesCount,
    recentMembers,
    products,
    offers,
    communities,
    templates,
    issued,
  ] = await Promise.all([
    prisma.portalMember.count({ where: { organizationId: org.id } }),
    prisma.portalMember.count({ where: { organizationId: org.id, status: 'ACTIVE' } }),
    prisma.courseProduct.count({ where: { organizationId: org.id } }),
    prisma.communityGroup.count({ where: { organizationId: org.id } }),
    prisma.issuedCredential.count({ where: { organizationId: org.id } }),
    prisma.portalMember.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.courseProduct.findMany({
      where: { organizationId: org.id },
      include: {
        categories: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
            },
          },
        },
        offers: {
          include: {
            offer: { select: { id: true, title: true, price: true, currency: true } },
          },
        },
        communityGroup: { select: { id: true, name: true, slug: true } },
        _count: { select: { lessons: true, progresses: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.courseOffer.findMany({
      where: { organizationId: org.id },
      include: {
        products: {
          include: {
            course: { select: { id: true, title: true, slug: true, thumbnailUrl: true } },
          },
        },
        upsells: { orderBy: { order: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.communityGroup.findMany({
      where: { organizationId: org.id },
      include: {
        channels: { orderBy: { order: 'asc' } },
        members: {
          include: {
            member: { select: { fullName: true, email: true, avatarUrl: true } },
          },
          orderBy: { points30d: 'desc' },
          take: 20,
        },
        _count: { select: { members: true, posts: true, courses: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.credentialTemplate.findMany({
      where: { organizationId: org.id },
      include: {
        course: { select: { id: true, title: true } },
        _count: { select: { issued: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.issuedCredential.findMany({
      where: { organizationId: org.id },
      include: {
        template: { select: { id: true, title: true, type: true } },
        member: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { issuedAt: 'desc' },
      take: 50,
    }),
  ]);

  return (
    <MembershipsHubClient
      portalConfig={{
        id: portalConfig.id,
        portalSlug: portalConfig.portalSlug,
        customDomain: portalConfig.customDomain,
        portalName: portalConfig.portalName,
        description: portalConfig.description,
        primaryColor: portalConfig.primaryColor,
        secondaryColor: portalConfig.secondaryColor,
        logoUrl: portalConfig.logoUrl,
        faviconUrl: portalConfig.faviconUrl,
        appPermissionsJson: (portalConfig.appPermissionsJson as Record<string, boolean>) || {},
        defaultLanguage: portalConfig.defaultLanguage,
        chatWidgetEnabled: portalConfig.chatWidgetEnabled,
        emailSettingsJson: (portalConfig.emailSettingsJson as Record<string, boolean>) || {},
      }}
      stats={{
        totalMembers,
        activeMembers,
        coursesCount,
        communitiesCount,
        certificatesCount,
      }}
      recentMembers={recentMembers.map((m) => ({
        id: m.id,
        email: m.email,
        fullName: m.fullName,
        status: m.status,
        createdAt: m.createdAt.toISOString(),
      }))}
      products={products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        thumbnailUrl: p.thumbnailUrl,
        bannerUrl: p.bannerUrl,
        themeLayout: p.themeLayout as 'CLASSIC' | 'NEW_YORK' | 'NEUE' | 'NEO_CLASSIC',
        instructorName: p.instructorName,
        instructorBio: p.instructorBio,
        instructorAvatar: p.instructorAvatar,
        published: p.published,
        communityGroupId: p.communityGroupId,
        communityGroup: p.communityGroup,
        categories: p.categories.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          order: c.order,
          lessons: c.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            slug: l.slug,
            order: l.order,
            contentType: l.contentType as 'VIDEO' | 'AUDIO' | 'ARTICLE' | 'ASSESSMENT',
            videoUrl: l.videoUrl,
            audioUrl: l.audioUrl,
            thumbnailUrl: l.thumbnailUrl,
            bodyHtml: l.bodyHtml,
            published: l.published,
          })),
        })),
        offers: p.offers,
        _count: p._count,
      }))}
      offers={offers.map((o) => ({
        id: o.id,
        title: o.title,
        slug: o.slug,
        description: o.description,
        pricingType: o.pricingType as 'FREE' | 'ONE_TIME' | 'RECURRING',
        price: o.price,
        currency: o.currency,
        customPriceDisplay: o.customPriceDisplay,
        isTestMode: o.isTestMode,
        published: o.published,
        checkoutPosterUrl: o.checkoutPosterUrl,
        checkoutLogoUrl: o.checkoutLogoUrl,
        requirePhone: o.requirePhone,
        requireAddress: o.requireAddress,
        termsType: o.termsType as 'NONE' | 'REQUIRED' | 'CUSTOM',
        customTermsText: o.customTermsText,
        products: o.products,
        upsells: o.upsells,
      }))}
      communities={communities.map((g) => ({
        id: g.id,
        name: g.name,
        slug: g.slug,
        description: g.description,
        isPublic: g.isPublic,
        faviconUrl: g.faviconUrl,
        coverImageUrl: g.coverImageUrl,
        ownerEmail: g.ownerEmail,
        channels: g.channels,
        members: g.members.map((m) => ({
          id: m.id,
          role: m.role,
          points30d: m.points30d,
          member: m.member,
        })),
        _count: g._count,
      }))}
      templates={templates.map((t) => ({
        id: t.id,
        type: t.type as 'CERTIFICATE' | 'BADGE',
        title: t.title,
        description: t.description,
        courseId: t.courseId,
        canvasJson: t.canvasJson,
        bgImageUrl: t.bgImageUrl,
        badgeIconUrl: t.badgeIconUrl,
        course: t.course || undefined,
        _count: t._count,
      }))}
      issued={issued.map((i) => ({
        id: i.id,
        recipientName: i.recipientName,
        courseTitle: i.courseTitle,
        verificationCode: i.verificationCode,
        issuedAt: i.issuedAt.toISOString(),
        template: i.template,
        member: i.member ? { id: i.member.id, fullName: i.member.fullName, email: i.member.email } : undefined,
      }))}
    />
  );
}
