import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { OnboardingWizardClient } from '@/components/onboarding/OnboardingWizardClient';
import { IvoryOnboardingWizard } from '@/components/onboarding/IvoryOnboardingWizard';

export default async function OnboardingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ preview?: string; demo?: string; mode?: string; v2?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const sp = searchParams ? await searchParams : {};
  const isPreview = sp?.preview === 'true' || sp?.demo === 'true';
  const isV2 = sp?.v2 === 'true' || sp?.mode === 'ivory';

  if (!isPreview) {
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
  }

  if (isV2) {
    return (
      <main className="min-h-screen bg-[#F4F1EA] text-[#0E1512] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <IvoryOnboardingWizard />
        </div>
      </main>
    );
  }

  return <OnboardingWizardClient isPreview={isPreview} />;
}
