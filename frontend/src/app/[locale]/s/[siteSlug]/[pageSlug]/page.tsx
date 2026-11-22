// Public landing-page renderer.
// URL: /{locale}/s/{siteSlug}/{pageSlug}
// Supports SiteProject (Funnels, Websites, Stores) with A/B Split Test and Chat Widget
export const runtime = 'nodejs';

import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { prisma } from '@/lib/server/prisma';
import { BlockRenderer } from '@/components/sites/BlockRenderer';
import { BrandedFooter } from '@/components/sites/BrandedFooter';
import { loadBrand, brandCssVars } from '@/lib/syncrolum/brand';
import type { Block } from '@/lib/syncrolum/site-blocks';

type Params = { locale: string; siteSlug: string; pageSlug: string };

async function loadPage(siteSlug: string, pageSlug: string) {
  const normalizedPath = `/${pageSlug.replace(/^\//, '')}`;

  // 1. Try finding modern SiteProject page
  const modernPage = await prisma.sitePage.findFirst({
    where: {
      OR: [{ slug: pageSlug }, { path: normalizedPath }],
      isPublished: true,
      project: { slug: siteSlug, status: 'PUBLISHED' },
    },
    include: {
      project: {
        select: { id: true, name: true, slug: true, organizationId: true },
      },
    },
  });

  if (modernPage && modernPage.project) {
    return {
      type: 'MODERN' as const,
      page: modernPage,
      orgId: modernPage.project.organizationId,
      title: modernPage.name,
      siteName: modernPage.project.name,
    };
  }

  // 2. Fallback to legacy Site page
  const legacyPage = await prisma.sitePage.findFirst({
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

  if (legacyPage && legacyPage.site) {
    return {
      type: 'LEGACY' as const,
      page: legacyPage,
      orgId: legacyPage.site.organizationId,
      title: legacyPage.title,
      siteName: legacyPage.site.name,
    };
  }

  return null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { siteSlug, pageSlug } = await params;
  const match = await loadPage(siteSlug, pageSlug);
  if (!match) return { title: 'Page introuvable' };

  const brand = await loadBrand(match.orgId);
  const title = `${match.title} · ${match.siteName}`;
  const icons = brand.faviconUrl ? { icon: brand.faviconUrl } : undefined;

  return {
    title,
    ...(icons ? { icons } : {}),
  };
}

export default async function PublicSitePage({
  params,
}: {
  params: Promise<Params>;
}): Promise<React.ReactElement> {
  const { siteSlug, pageSlug } = await params;
  const match = await loadPage(siteSlug, pageSlug);
  if (!match) notFound();

  const brand = await loadBrand(match.orgId);

  // Check active Chat Widget for this organization
  const activeChatWidget = await prisma.chatWidgetConfig.findFirst({
    where: { organizationId: match.orgId },
    select: { id: true },
  });

  // Handle Split Test A/B if enabled
  let contentToRender: any = null;
  if (match.type === 'MODERN' && match.page.isSplitTestEnabled) {
    const cookieStore = await cookies();
    const cookieKey = `syncrolum_ab_${match.page.id}`;
    const variantCookie = cookieStore.get(cookieKey)?.value;
    const isControl = variantCookie ? variantCookie === 'control' : Math.random() * 100 < match.page.controlTrafficPct;

    contentToRender = isControl ? match.page.contentJson : (match.page.variationContentJson || match.page.contentJson);
  } else if (match.type === 'MODERN') {
    contentToRender = match.page.contentJson;
  }

  const legacyBlocks = Array.isArray(match.page.blocksJson) ? (match.page.blocksJson as unknown as Block[]) : [];

  return (
    <main
      className="min-h-screen bg-white"
      style={{ ...brandCssVars(brand), fontFamily: 'var(--brand-body-font)' }}
    >
      {match.type === 'MODERN' && Array.isArray(contentToRender) ? (
        <div className="space-y-6">
          {contentToRender.map((section: any, idx: number) => (
            <section
              key={section.id || idx}
              style={{
                backgroundColor: section.styles?.backgroundColor || '#ffffff',
                paddingTop: section.styles?.paddingTop || '48px',
                paddingBottom: section.styles?.paddingBottom || '48px',
              }}
            >
              <div className="max-w-4xl mx-auto px-6 space-y-6">
                {(section.rows || []).map((row: any, rIdx: number) => (
                  <div
                    key={row.id || rIdx}
                    className={`grid gap-6 ${
                      row.columns?.length === 2
                        ? 'grid-cols-1 md:grid-cols-2'
                        : row.columns?.length === 3
                        ? 'grid-cols-1 md:grid-cols-3'
                        : 'grid-cols-1'
                    }`}
                  >
                    {(row.columns || []).map((col: any, cIdx: number) => (
                      <div key={col.id || cIdx} className="space-y-4">
                        {(col.elements || []).map((el: any, eIdx: number) => (
                          <div key={el.id || eIdx}>
                            {el.type === 'HEADING' && (
                              <h1
                                style={{ textAlign: el.props?.textAlign || 'center', color: el.props?.color || '#0f172a' }}
                                className="text-3xl font-extrabold tracking-tight"
                              >
                                {el.props?.text}
                              </h1>
                            )}
                            {el.type === 'PARAGRAPH' && (
                              <p
                                style={{ textAlign: el.props?.textAlign || 'center', color: el.props?.color || '#475569' }}
                                className="text-base leading-relaxed"
                              >
                                {el.props?.text}
                              </p>
                            )}
                            {el.type === 'BUTTON' && (
                              <div style={{ textAlign: el.props?.textAlign || 'center' }}>
                                <a
                                  href={el.props?.buttonUrl || '#'}
                                  style={{ backgroundColor: el.props?.backgroundColor || '#0d9488', color: '#ffffff' }}
                                  className="inline-block rounded-xl px-8 py-3.5 font-bold text-sm shadow-md hover:opacity-95 transition"
                                >
                                  {el.props?.text}
                                </a>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <BlockRenderer blocks={legacyBlocks} siteId={match.page.siteId || ''} />
      )}

      <BrandedFooter brand={brand} />

      {/* Inject Live Chat Widget if enabled */}
      {activeChatWidget && (
        <script src={`/api/public/widget/${activeChatWidget.id}/loader.js`} async />
      )}
    </main>
  );
}
