import { setRequestLocale } from 'next-intl/server';
import { SocialPlannerView } from './SocialPlannerView';

export default async function SocialPlannerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SocialPlannerView />;
}
