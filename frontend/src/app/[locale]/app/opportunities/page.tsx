import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { OpportunitiesClient } from './OpportunitiesClient';

export const metadata = {
  title: 'Opportunités & Pipelines | Syncrolum CRM',
  description: 'Gestion des opportunités commerciales, pipelines de vente et suivi Kanban.',
};

export default async function OpportunitiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-8 text-slate-500">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
            <span>Chargement des opportunités...</span>
          </div>
        </div>
      }
    >
      <OpportunitiesClient />
    </Suspense>
  );
}
