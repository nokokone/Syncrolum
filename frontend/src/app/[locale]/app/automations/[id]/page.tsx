import { setRequestLocale } from 'next-intl/server';
import { WorkflowBuilderClient } from './WorkflowBuilderClient';

export default async function WorkflowPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return <WorkflowBuilderClient locale={locale} workflowId={id} />;
}
