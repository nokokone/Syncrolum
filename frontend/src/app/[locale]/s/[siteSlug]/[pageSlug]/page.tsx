// Public landing-page renderer.
// URL: /{locale}/s/{siteSlug}/{pageSlug}
//
// Returns 404 unless BOTH the Site and the SitePage carry isPublished = true.
// No auth, no CSRF — this is the public face of the user's workspace.

export const runtime = 'nodejs';

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/server/prisma';
import { BlockRenderer } from '@/components/sites/BlockRenderer';
import { BrandedFooter } from '@/components/sites/BrandedFooter';
import { loadBrand, brandCssVars } from '@/lib/syncrolum/brand';
import type { Block } from '@/lib/syncrolum/site-blocks';

type Params = { locale: string; siteSlug: string; pageSlug: string };

async function loadPage(siteSlug: string, pageSlug: string) {
  // One join; filters applied so a draft page or a draft site never leaks.
  const page = await prisma.sitePage.findFirst({
    where: {
      slug: pageSlug,
      isPublished: true,
      site: { slug: siteSlug, isPublished: true },
    },
    include: {
      site: {
        select: { id: true, name: true, slug: true, organizationId: true },
      },
    },
  });
  return page;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { siteSlug, pageSlug } = await params;
  const page = await loadPage(siteSlug, pageSlug);
  if (!page) return { title: 'Page introuvable' };
  const brand = await loadBrand(page.site.organizationId);
  const title = page.seoTitle || `${page.title} · ${page.site.name}`;
  const description = page.seoDescription ?? undefined;
  const icons = brand.faviconUrl ? { icon: brand.faviconUrl } : undefined;
  return {
    title,
    ...(description ? { description } : {}),
    ...(icons ? { icons } : {}),
  };
}

export default async function PublicSitePage({
  params,
}: {
  params: Promise<Params>;
}): Promise<React.ReactElement> {
  const { siteSlug, pageSlug } = await params;
  const page = await loadPage(siteSlug, pageSlug);
  if (!page) notFound();

  const brand = await loadBrand(page.site.organizationId);
  const blocks = Array.isArray(page.blocksJson) ? (page.blocksJson as unknown as Block[]) : [];

  return (
    <main
      className="min-h-screen bg-white"
      style={{ ...brandCssVars(brand), fontFamily: 'var(--brand-body-font)' }}
    >
      <BlockRenderer blocks={blocks} siteId={page.site.id} />
      <BrandedFooter brand={brand} />
    </main>
  );
}
