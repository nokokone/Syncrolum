import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { ensureDefaultPipeline } from '@/lib/crm/default-pipeline';
import { prisma } from '@/lib/server/prisma';
import { Plus } from 'lucide-react';

export default async function PipelinePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.pipeline');

  const user = await getCurrentUser();
  const org = user ? await getCurrentOrg(user.id) : null;

  const pipeline = org ? await ensureDefaultPipeline(org.id) : null;

  const stagesWithDeals = pipeline
    ? await prisma.pipelineStage.findMany({
        where: { pipelineId: pipeline.id },
        orderBy: { position: 'asc' },
        include: {
          deals: {
            orderBy: { createdAt: 'desc' },
            take: 20,
            include: { contact: { select: { firstName: true, lastName: true, company: true } } },
          },
        },
      })
    : [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-ink-600">{t('subtitle')}</p>
        </div>
        <button type="button" className="btn btn-primary">
          <Plus className="h-4 w-4" />
          {t('newDeal')}
        </button>
      </div>

      <div className="mt-7 flex gap-4 overflow-x-auto pb-4">
        {stagesWithDeals.map((stage) => {
          const total = stage.deals.reduce(
            (sum, d) => sum + (d.valueCents ?? 0),
            0,
          );
          return (
            <div
              key={stage.id}
              className="flex w-72 shrink-0 flex-col rounded-xl border border-ink-200 bg-white"
            >
              <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: stage.color }}
                  />
                  <h3 className="text-sm font-semibold text-ink-900">
                    {stage.name}
                  </h3>
                </div>
                <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                  {stage.deals.length}
                </span>
              </div>
              <div className="px-4 py-2 text-xs text-ink-500">
                Total : ${(total / 100).toFixed(0)}
              </div>
              <ul className="flex-1 space-y-2 overflow-y-auto p-3">
                {stage.deals.length === 0 ? (
                  <li className="rounded-md border border-dashed border-ink-200 bg-ink-50/40 p-4 text-center text-xs text-ink-500">
                    {t('empty')}
                  </li>
                ) : (
                  stage.deals.map((deal) => (
                    <li
                      key={deal.id}
                      className="rounded-lg border border-ink-200 bg-white p-3 shadow-sm transition hover:border-brand-300 hover:shadow"
                    >
                      <p className="text-sm font-medium text-ink-900">
                        {deal.title}
                      </p>
                      {deal.contact && (
                        <p className="mt-0.5 text-xs text-ink-500">
                          {[deal.contact.firstName, deal.contact.lastName]
                            .filter(Boolean)
                            .join(' ') ||
                            deal.contact.company ||
                            '—'}
                        </p>
                      )}
                      {deal.valueCents != null && (
                        <p className="mt-2 text-xs font-semibold text-brand-700">
                          ${(deal.valueCents / 100).toFixed(2)} {deal.currency}
                        </p>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
