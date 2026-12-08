import { setRequestLocale } from 'next-intl/server';
import SocialPlannerPage from '@/components/social/SocialPlannerPage';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SocialPlannerPage />;
}
