import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { SettingsClient } from './SettingsClient';

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);

  return (
    <SettingsClient
      user={{ email: user.email, name: user.name }}
      org={
        org
          ? {
              id: org.id,
              slug: org.slug,
              name: org.name,
              plan: org.plan,
              billingStatus: org.billingStatus,
              isOwner: org.ownerId === user.id,
            }
          : null
      }
    />
  );
}
