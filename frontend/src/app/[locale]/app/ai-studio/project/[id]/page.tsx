import { setRequestLocale } from 'next-intl/server';
import { AIStudioWorkspaceClient } from '@/components/ai-studio/AIStudioWorkspaceClient';

export default async function AIStudioProjectWorkspacePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return <AIStudioWorkspaceClient projectId={id} locale={locale} />;
}
