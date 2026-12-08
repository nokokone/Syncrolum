import { setRequestLocale } from 'next-intl/server';
import { EmailCampaignAssistant } from '@/components/part6/marketing/EmailCampaignAssistant';

export default async function EmailCampaignsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="space-y-6">
      <EmailCampaignAssistant />
    </div>
  );
}
