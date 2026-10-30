import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { ReputationClient } from './ReputationClient';

export default async function ReputationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);
  return <ReputationClient orgSlug={org.slug} />;
}
