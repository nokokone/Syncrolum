import { setRequestLocale } from 'next-intl/server';
import { AgencyMobileAppClient } from '@/components/mobile-app/AgencyMobileAppClient';
import { getAgencyMobileAppConfig } from '@/lib/server/mobile-app/service';
import { prisma } from '@/lib/server/prisma';
import { getCurrentUser } from '@/lib/syncrolum/current-user';

export default async function AgencyMobileAppPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  let initialData = null;
  try {
    const user = await getCurrentUser().catch(() => null);
    if (user?.id) {
      const agency = await prisma.agency.findFirst({
        where: { ownerId: user.id },
      });
      if (agency) {
        initialData = await getAgencyMobileAppConfig(agency.id);
      }
    }
  } catch (err) {
    console.warn('[AgencyMobileAppPage] Failed to fetch server initial data:', err);
  }

  return <AgencyMobileAppClient locale={locale} initialData={initialData as any} />;
}
