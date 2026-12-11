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
    const isControl = variantCookie
      ? variantCookie === 'control'
      : Math.random() * 100 < match.page.controlTrafficPct;

    contentToRender = isControl
      ? match.page.contentJson
      : match.page.variationContentJson || match.page.contentJson;
  } else if (match.type === 'MODERN') {
    contentToRender = match.page.contentJson;
  }

  const legacyBlocks = Array.isArray(match.page.blocksJson)
    ? (match.page.blocksJson as unknown as Block[])
    : [];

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
                                style={{
                                  textAlign: el.props?.textAlign || 'center',
                                  color: el.props?.color || '#0f172a',
                                }}
                                className="text-3xl sm:text-4xl font-extrabold tracking-tight"
                              >
                                {el.props?.text}
                              </h1>
                            )}
                            {el.type === 'SUBHEADING' && (
                              <h2
                                style={{
                                  textAlign: el.props?.textAlign || 'center',
                                  color: el.props?.color || '#334155',
                                }}
                                className="text-xl sm:text-2xl font-bold tracking-tight"
                              >
                                {el.props?.text}
                              </h2>
                            )}
                            {el.type === 'PARAGRAPH' && (
                              <p
                                style={{
                                  textAlign: el.props?.textAlign || 'center',
                                  color: el.props?.color || '#475569',
                                }}
                                className="text-base leading-relaxed"
                              >
                                {el.props?.text}
                              </p>
                            )}
                            {el.type === 'BUTTON' && (
                              <div style={{ textAlign: el.props?.textAlign || 'center' }}>
                                <a
                                  href={el.props?.buttonUrl || '#'}
                                  style={{
                                    backgroundColor: el.props?.backgroundColor || '#0d9488',
                                    color: '#ffffff',
                                  }}
                                  className="inline-block rounded-xl px-8 py-3.5 font-bold text-sm shadow-md hover:opacity-95 transition"
                                >
                                  {el.props?.text}
                                </a>
                              </div>
                            )}
                            {el.type === 'VIDEO' && (
                              <div className="rounded-2xl border border-slate-200 bg-slate-900 p-8 text-center text-white space-y-2">
                                <p className="font-bold text-base">
                                  {el.props?.text || 'Vidéo de Présentation'}
                                </p>
                                <p className="text-xs text-slate-400 font-mono">
                                  {el.props?.videoUrl || 'https://youtube.com'}
                                </p>
                              </div>
                            )}
                            {el.type === 'COUNTDOWN' && (
                              <div className="p-4 bg-teal-50 rounded-2xl border border-teal-200 text-center">
                                <span className="text-xs font-bold text-teal-800 uppercase tracking-widest block">
                                  {el.props?.text || 'Offre à durée limitée'}
                                </span>
                                <div className="flex justify-center gap-4 text-2xl font-mono font-bold text-teal-950 mt-1">
                                  <span>02j</span>:<span>14h</span>:<span>45m</span>:
                                  <span>20s</span>
                                </div>
                              </div>
                            )}
                            {el.type === 'PROGRESS_BAR' && (
                              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                <div className="flex justify-between text-xs font-bold text-slate-700">
                                  <span>{el.props?.text}</span>
                                  <span className="text-teal-700">
                                    {el.props?.progressPct || 65}%
                                  </span>
                                </div>
                                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-teal-600 rounded-full"
                                    style={{ width: `${el.props?.progressPct || 65}%` }}
                                  />
                                </div>
                              </div>
                            )}
                            {el.type === 'FORM' && (
                              <div className="p-6 rounded-2xl border border-teal-200 bg-teal-50/40 space-y-4 max-w-lg mx-auto shadow-sm">
                                <h3 className="font-bold text-slate-900 text-base text-center">
                                  {el.props?.text}
                                </h3>
                                <div className="space-y-3 text-xs">
                                  <input
                                    type="text"
                                    placeholder="Votre Prénom"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none focus:border-teal-500"
                                  />
                                  <input
                                    type="email"
                                    placeholder="Votre Adresse Email"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none focus:border-teal-500"
                                  />
                                  <input
                                    type="tel"
                                    placeholder="Numéro WhatsApp (+225...)"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-800 outline-none focus:border-teal-500"
                                  />
                                  <button
                                    type="button"
                                    className="w-full py-3 rounded-xl bg-teal-600 text-white font-bold hover:bg-teal-700 shadow-xs transition"
                                  >
                                    {el.props?.buttonText || 'Valider et Continuer →'}
                                  </button>
                                </div>
                              </div>
                            )}
                            {el.type === 'PRODUCT_CARD' && (
                              <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3 max-w-md mx-auto">
                                <span className="rounded bg-teal-50 text-teal-700 text-[11px] font-bold px-2 py-0.5 border border-teal-200">
                                  Produit Officiel
                                </span>
                                <h4 className="font-bold text-slate-900 text-base">
                                  {el.props?.text}
                                </h4>
                                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                  <span className="text-xl font-extrabold text-teal-700">
                                    25 000 XOF
                                  </span>
                                  <button
                                    type="button"
                                    className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-xs"
                                  >
                                    Commander
                                  </button>
                                </div>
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
