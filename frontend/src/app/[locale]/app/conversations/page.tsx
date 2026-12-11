import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { ConversationsClient } from './ConversationsClient';

export default async function ConversationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full min-h-[600px] text-slate-500">
          Chargement des conversations...
        </div>
      }
    >
      <ConversationsClient />
    </Suspense>
  );
}
