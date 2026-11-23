export const runtime = 'nodejs';

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { generateSmartReviewSummary } from '@/lib/server/reputation/service';
import { Star, CheckCircle, Sparkles } from 'lucide-react';

interface Props {
  params: Promise<{ widgetId: string }>;
}

export default async function ReputationWidgetEmbedPage({ params }: Props) {
  const { widgetId } = await params;

  const widget = await prisma.reviewWidget.findUnique({
    where: { id: widgetId },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!widget) notFound();

  const config = (widget.configJson as Record<string, unknown>) || {};
  const minRating = typeof config.minRating === 'number' ? config.minRating : 1;
  const maxItems = typeof config.maxItems === 'number' ? config.maxItems : 10;
  const title = (config.title as string) || 'Ce que nos clients disent de nous';
  const subtitle = (config.subtitle as string) || '';
  const isDark = widget.templateKey === 'DARK_BAR';
  const aiSummaryEnabled = Boolean(config.aiSummaryEnabled);
  const aiPosition = (config.aiSummaryPosition as string) || 'TOP';

  const reviews = await prisma.testimonial.findMany({
    where: {
      organizationId: widget.organizationId,
      status: 'APPROVED',
      rating: { gte: minRating },
    },
    orderBy: { createdAt: 'desc' },
    take: maxItems,
  });

  const allApproved = await prisma.testimonial.findMany({
    where: { organizationId: widget.organizationId, status: 'APPROVED' },
    select: { rating: true, authorName: true, body: true },
  });

  const totalReviews = allApproved.length;
  const avgRating =
    totalReviews > 0
      ? Number((allApproved.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
      : 5.0;

  const aiSummary = aiSummaryEnabled ? generateSmartReviewSummary(allApproved) : null;

  return (
    <div
      className={`min-h-screen p-4 sm:p-6 transition-colors font-sans ${
        isDark ? 'bg-slate-950 text-white' : 'bg-white text-slate-900'
      }`}
    >
      {/* En-tête du Widget */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4 border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{title}</h2>
          {subtitle && (
            <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 text-amber-500">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 ${
                  i < Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                }`}
              />
            ))}
          </div>
          <span className="font-bold text-base">{avgRating} / 5</span>
          <span className="text-xs text-slate-500">({totalReviews} avis)</span>
        </div>
      </div>

      {/* Résumé IA (Position HAUT) */}
      {aiSummary && aiPosition === 'TOP' && (
        <div className="mb-6 rounded-xl border border-teal-200 bg-teal-50/70 dark:bg-teal-950/30 dark:border-teal-900/60 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-600 text-white">
              <Sparkles className="w-3.5 h-3.5" />
              Résumé IA
            </span>
            <span className="text-xs font-medium text-teal-800 dark:text-teal-300">
              Sentiment global : {aiSummary.overallSentiment}
            </span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 mb-2">
            {aiSummary.executiveSummary}
          </p>
          <div className="flex flex-wrap gap-2">
            {aiSummary.strengths.slice(0, 3).map((s, idx) => (
              <span
                key={idx}
                className="text-xs bg-white dark:bg-slate-900 px-2 py-1 rounded-md text-teal-700 dark:text-teal-300 border border-teal-100 dark:border-teal-800 flex items-center gap-1"
              >
                <CheckCircle className="w-3 h-3 text-teal-600" />
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Contenu selon le modèle */}
      {reviews.length === 0 ? (
        <div className="py-12 text-center text-slate-500 text-sm">
          Aucun avis publié pour le moment.
        </div>
      ) : widget.templateKey === 'GRID_CARDS' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`p-4 rounded-xl border flex flex-col justify-between ${
                isDark
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200 shadow-sm hover:shadow'
              }`}
            >
              <div>
                <div className="flex items-center gap-1 text-amber-500 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <p className={`text-sm italic mb-4 line-clamp-4 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  "{r.body}"
                </p>
              </div>
              <div className="border-t pt-3 border-slate-100 dark:border-slate-800">
                <div className="font-semibold text-sm">{r.authorName}</div>
                {r.authorRole && (
                  <div className="text-xs text-slate-500">{r.authorRole}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : widget.templateKey === 'CAROUSEL' ? (
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`min-w-[280px] sm:min-w-[320px] max-w-[340px] p-4 rounded-xl border snap-start flex flex-col justify-between ${
                isDark
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center gap-1 text-amber-500 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <p className={`text-sm italic mb-4 line-clamp-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  "{r.body}"
                </p>
              </div>
              <div className="border-t pt-2 border-slate-100 dark:border-slate-800">
                <span className="font-semibold text-sm">{r.authorName}</span>
                {r.authorRole && <span className="text-xs text-slate-500 block">{r.authorRole}</span>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* CLASSIC_BAR, DARK_BAR & LIST_FEED */
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`p-4 rounded-xl border ${
                isDark
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{r.authorName}</span>
                  {r.authorRole && (
                    <span className="text-xs text-slate-500">({r.authorRole})</span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {r.body}
              </p>
              {r.responseBody && (
                <div className="mt-3 pl-3 border-l-2 border-teal-500 bg-white dark:bg-slate-950 p-2 rounded-r-lg text-xs">
                  <span className="font-semibold text-teal-600 block mb-0.5">
                    Réponse de {widget.organization.name} :
                  </span>
                  <p className="text-slate-600 dark:text-slate-400">{r.responseBody}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Résumé IA (Position BAS) */}
      {aiSummary && aiPosition === 'BOTTOM' && (
        <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/70 dark:bg-teal-950/30 dark:border-teal-900/60 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-600 text-white">
              <Sparkles className="w-3.5 h-3.5" />
              Résumé IA
            </span>
            <span className="text-xs font-medium text-teal-800 dark:text-teal-300">
              Sentiment global : {aiSummary.overallSentiment}
            </span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {aiSummary.executiveSummary}
          </p>
        </div>
      )}

      {/* Footer Branding */}
      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
        <a
          href="https://www.syncrolum.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-600 transition-colors"
        >
          Propulsé par <span className="font-semibold text-teal-600">Syncrolum</span>
        </a>
      </div>
    </div>
  );
}
