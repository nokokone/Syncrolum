import { setRequestLocale } from 'next-intl/server';
import { CampaignsClient } from './CampaignsClient';

export default async function CampaignsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CampaignsClient />;
}
