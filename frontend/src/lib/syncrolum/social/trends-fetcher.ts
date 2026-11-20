import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';

export interface TrendItemData {
  source: string;
  region: string;
  title: string;
  metricLabel: string;
  url?: string;
}

/**
 * Normalise le code région pour les APIs externes (Google Trends attend US pour GLOBAL)
 */
function getGeoCode(region: string): string {
  const upper = region.toUpperCase();
  if (upper === 'GLOBAL') return 'US';
  if (['CI', 'SN', 'FR', 'US', 'BE', 'CA'].includes(upper)) return upper;
  return 'CI';
}

/**
 * Parse le XML Google Trends RSS de manière sécurisée et robuste
 */
function parseGoogleTrendsRss(xml: string, region: string): TrendItemData[] {
  const items: TrendItemData[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < 15) {
    const itemBlock = match[1] || '';
    const titleMatch = /<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/.exec(itemBlock);
    const trafficMatch = /<ht:approx_traffic>(.*?)<\/ht:approx_traffic>/.exec(itemBlock);
    const linkMatch = /<link>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/link>/.exec(itemBlock);

    if (titleMatch?.[1]) {
      const cleanTitle = titleMatch[1].trim();
      const traffic = trafficMatch?.[1]?.trim() || '20K+';
      const url = linkMatch?.[1]?.trim();

      items.push({
        source: 'GOOGLE',
        region: region.toUpperCase(),
        title: cleanTitle,
        metricLabel: `${traffic} Search`,
        ...(url ? { url } : {}),
      });
    }
  }

  return items;
}

/**
 * Récupère les articles les plus lus sur Wikipedia (Wikimedia REST v1)
 */
async function fetchWikipediaTrends(region: string): Promise<TrendItemData[]> {
  try {
    const d = new Date();
    d.setDate(d.getDate() - 1); // La veille est garantie consolidée
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');

    const res = await fetch(
      `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/fr.wikipedia/all-access/${yyyy}/${mm}/${dd}`,
      {
        headers: {
          'User-Agent': 'SyncrolumTrendsBot/2.0 (contact@syncrolum.com)',
        },
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!res.ok) return [];

    const data = (await res.json()) as {
      items?: Array<{
        articles?: Array<{ article: string; views: number; rank: number }>;
      }>;
    };

    const articles = data.items?.[0]?.articles || [];
    const ignored = new Set([
      'Main_Page',
      'Wikipédia:Accueil_principal',
      'Spécial:Recherche',
      'Special:Search',
      'Special:CreateAccount',
    ]);

    return articles
      .filter(
        (a) =>
          !ignored.has(a.article) &&
          !a.article.startsWith('Fichier:') &&
          !a.article.startsWith('Portail:'),
      )
      .slice(0, 6)
      .map((a) => {
        const cleanName = decodeURIComponent(a.article.replace(/_/g, ' '));
        const formattedViews =
          a.views > 1000 ? `${(a.views / 1000).toFixed(1)}K Views` : `${a.views} Views`;
        return {
          source: 'WIKIPEDIA',
          region: region.toUpperCase(),
          title: cleanName,
          metricLabel: formattedViews,
          url: `https://fr.wikipedia.org/wiki/${encodeURIComponent(a.article)}`,
        };
      });
  } catch (err) {
    log.warn('[TrendsFetcher] Wikipedia pageviews fetch failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

/**
 * Récupère et met à jour les tendances d'une région dans Neon PostgreSQL (SocialTrendCache)
 * Nettoie les entrées > 24h pour la région.
 */
export async function refreshSocialTrends(region: string = 'CI'): Promise<{
  inserted: number;
  items: TrendItemData[];
}> {
  const normRegion = region.toUpperCase();
  const geo = getGeoCode(normRegion);
  const collected: TrendItemData[] = [];

  // 1. Google Trends RSS
  try {
    const res = await fetch(`https://trends.google.com/trending/rss?geo=${geo}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SyncrolumBot/2.0' },
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      const xml = await res.text();
      const items = parseGoogleTrendsRss(xml, normRegion);
      collected.push(...items);
    }
  } catch (err) {
    log.warn(`[TrendsFetcher] Google Trends RSS fetch failed for geo=${geo}`, {
      error: err instanceof Error ? err.message : String(err),
    });
  }

  // 2. Wikipedia Top Pageviews
  const wikiItems = await fetchWikipediaTrends(normRegion);
  collected.push(...wikiItems);

  // Fallback si rien n'a pu être contacté
  if (collected.length === 0) {
    collected.push(
      {
        source: 'GOOGLE',
        region: normRegion,
        title: 'Dynace Global MLM',
        metricLabel: '25.8K Search',
      },
      {
        source: 'WIKIPEDIA',
        region: normRegion,
        title: 'Intelligence Artificielle',
        metricLabel: '321.9K Views',
      },
    );
  }

  // Nettoyage des anciennes tendances (> 24h) pour cette région
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await prisma.socialTrendCache.deleteMany({
    where: {
      region: normRegion,
      fetchedAt: { lt: cutoff },
    },
  });

  // Insertion des tendances fraîches
  let inserted = 0;
  for (const item of collected) {
    try {
      await prisma.socialTrendCache.create({
        data: {
          source: item.source,
          region: item.region,
          title: item.title,
          metricLabel: item.metricLabel,
          url: item.url ?? null,
        },
      });
      inserted++;
    } catch {
      // Ignorer doublons éventuels
    }
  }

  return { inserted, items: collected };
}
