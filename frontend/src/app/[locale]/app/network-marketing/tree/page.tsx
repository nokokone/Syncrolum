import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { NetworkTree } from '@/components/network-marketing/NetworkTree';
import { MlmStructuralTabs } from '@/components/network-marketing/MlmStructuralTabs';

export default async function NetworkMarketingTreePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // V23 — barre 5-onglets structurels intégrée en tête, cohérente avec
  // les 4 autres pages du module (Hub, Duplication, Commissions, Tools).
  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-6 py-8 lg:px-10">
        <MlmStructuralTabs locale={locale} />
        <NetworkTree locale={locale} userName={user.name || 'Leader'} orgName={org.name} />
      </div>
    </div>
  );
}
