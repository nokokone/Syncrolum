export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { CURATED_STOCK_PHOTOS, type StockPhotoItem } from '@/lib/server/media/stock-catalog';

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const category = (searchParams.get('category') || 'all').toLowerCase();

  let items: StockPhotoItem[] = [...CURATED_STOCK_PHOTOS];

  // Optional live query to Unsplash if API key is provided
  const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
  if (unsplashKey && q) {
    try {
      const unsplashUrl = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=12&orientation=landscape`;
      const res = await fetch(unsplashUrl, {
        headers: { Authorization: `Client-ID ${unsplashKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.results)) {
          const fetchedItems: StockPhotoItem[] = data.results.map((r: any) => ({
            id: `unsplash-${r.id}`,
            title: r.description || r.alt_description || 'Photo Unsplash',
            url: r.urls?.regular || r.urls?.full,
            thumbUrl: r.urls?.small || r.urls?.thumb,
            author: r.user?.name || 'Photographe Unsplash',
            authorUrl: r.user?.links?.html || 'https://unsplash.com',
            category: 'live',
            tags: Array.isArray(r.tags) ? r.tags.map((t: any) => t.title) : [],
          }));
          items = [...fetchedItems, ...items];
        }
      }
    } catch {
      // Fallback silently to curated catalog
    }
  }

  // Filter curated
  if (category !== 'all') {
    items = items.filter((it) => it.category === category);
  }

  if (q) {
    items = items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.tags.some((t) => t.toLowerCase().includes(q)) ||
        it.author.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({
    items,
    categories: [
      { id: 'all', label: 'Toutes les catégories' },
      { id: 'business', label: 'Business & Entreprise' },
      { id: 'tech', label: 'Technologie & Data' },
      { id: 'ecommerce', label: 'E-commerce & Paiements' },
      { id: 'education', label: 'Formation & Coaching' },
      { id: 'office', label: 'Espaces de travail' },
      { id: 'nature', label: 'Nature & Inspiration' },
    ],
  });
}
