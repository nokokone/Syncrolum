import { setRequestLocale } from 'next-intl/server';
import { EmailCampaignAssistant } from '@/components/part6/marketing/EmailCampaignAssistant';

export default async function EmailCampaignsV2Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="p-4 sm:p-6 lg:p-8 min-h-screen bg-canvas-bg">
      <EmailCampaignAssistant />
    </main>
  );
}
