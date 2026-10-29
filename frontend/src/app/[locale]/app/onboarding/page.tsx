import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { OnboardingForm } from './OnboardingForm';

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  // Already onboarded → go straight to the dashboard.
  const org = await getCurrentOrg(user.id);
  if (org) redirect(`/${locale}/app/dashboard`);

  return <OnboardingForm />;
}
