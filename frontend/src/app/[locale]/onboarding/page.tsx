import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { OnboardingWizardClient } from '@/components/onboarding/OnboardingWizardClient';

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/${locale}/signup`);
  }

  const org = await getCurrentOrg(user.id);
  if (user.onboardingCompleted || org) {
    if (!user.onboardingCompleted && org) {
      await prisma.user
        .update({
          where: { id: user.id },
          data: { onboardingCompleted: true, onboardingStep: 10 },
        })
        .catch(() => null);
    }
    redirect(`/${locale}/app/dashboard`);
  }

  return <OnboardingWizardClient />;
}
