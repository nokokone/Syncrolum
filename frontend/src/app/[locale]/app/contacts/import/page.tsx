import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { ImportWizardClient } from './ImportWizardClient';

export default async function ContactsImportPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={<div className="p-8 text-slate-500">Chargement de l'assistant d'import...</div>}
    >
      <ImportWizardClient />
    </Suspense>
  );
}
