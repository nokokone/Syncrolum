import React from 'react';
import { SyncrolumSplitAuthPage } from '@/components/auth/SyncrolumSplitAuthPage';

export const metadata = {
  title: 'Créer un compte — Syncrolum',
  description:
    '14 jours d’essai gratuit sur le plan Essentiel. Sans carte bancaire. CRM, pipelines, automatisations et paiements multi-passerelle.',
};

type LocaleCode = 'fr' | 'en' | 'es' | 'de' | 'ar';
const SUPPORTED: readonly LocaleCode[] = ['fr', 'en', 'es', 'de', 'ar'];

function isLocale(x: string): x is LocaleCode {
  return (SUPPORTED as readonly string[]).includes(x);
}

export default async function AuthPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mode?: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  const sp = await searchParams;
  const fallbackLocale: LocaleCode = isLocale(locale) ? locale : 'fr';
  const mode: 'signup' | 'login' = sp.mode === 'login' ? 'login' : 'signup';
  return <SyncrolumSplitAuthPage defaultLocale={fallbackLocale} defaultMode={mode} />;
}
