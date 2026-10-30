// Server component for a TestimonialsBlock on a public site page. Resolves
// the OWNING site's organization and fetches up to `limit` APPROVED
// testimonials. Hidden entirely when there is nothing APPROVED yet — a
// published page should not show "0 testimonials".

import { prisma } from '@/lib/server/prisma';
import { Star } from 'lucide-react';

type Props = {
  siteId: string;
  title?: string;
  subtitle?: string;
  limit?: number;
};

export async function TestimonialsBlock({
  siteId,
  title,
  subtitle,
  limit = 6,
}: Props): Promise<React.ReactElement | null> {
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { organizationId: true },
  });
  if (!site) return null;

  const items = await prisma.testimonial.findMany({
    where: { organizationId: site.organizationId, status: 'APPROVED' },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, authorName: true, authorRole: true, rating: true, body: true },
  });
  if (items.length === 0) return null;

  return (
    <section className="bg-ink-50 px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl">
        {title && (
          <h2 className="text-center text-3xl font-bold text-ink-900 sm:text-4xl">{title}</h2>
        )}
        {subtitle && <p className="mx-auto mt-3 max-w-2xl text-center text-ink-600">{subtitle}</p>}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <article key={t.id} className="rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
              <div className="flex gap-0.5 text-amber-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${n <= t.rating ? 'fill-current' : 'text-ink-200'}`}
                  />
                ))}
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-ink-700">{t.body}</p>
              <div className="mt-4 border-t border-ink-100 pt-3">
                <p className="text-sm font-semibold text-ink-900">{t.authorName}</p>
                {t.authorRole && <p className="text-xs text-ink-500">{t.authorRole}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
