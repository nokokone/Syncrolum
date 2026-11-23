import { setRequestLocale } from 'next-intl/server';
import { SignupWizardClient } from '@/components/onboarding/SignupWizardClient';

export default async function SignupPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SignupWizardClient />;
}
