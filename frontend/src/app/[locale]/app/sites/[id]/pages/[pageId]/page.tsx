import { setRequestLocale } from 'next-intl/server';
import { PageEditorClient } from './PageEditorClient';

export default async function SitePageEditor({
  params,
}: {
  params: Promise<{ locale: string; id: string; pageId: string }>;
}) {
  const { locale, id, pageId } = await params;
  setRequestLocale(locale);
  return <PageEditorClient siteId={id} pageId={pageId} />;
}
