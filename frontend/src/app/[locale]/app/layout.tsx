import { setRequestLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/app/Sidebar';
import { TopBar } from '@/components/app/TopBar';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { AskAiProvider } from '@/contexts/AskAiContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { AskAiDrawer } from '@/components/ai/AskAiDrawer';
import { WelcomeBubble } from '@/components/onboarding/WelcomeBubble';

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  const initialAccountId = cookieStore.get('syncrolum_active_account_id')?.value ?? null;

  // The middleware already enforces that an authenticated cookie is present;
  // If user onboarding is not completed, redirect immediately to the onboarding flow.
  const user = await getCurrentUser().catch(() => null);

  if (user && !user.onboardingCompleted) {
    const org = await getCurrentOrg(user.id);
    if (org) {
      await prisma.user
        .update({
          where: { id: user.id },
          data: { onboardingCompleted: true, onboardingStep: 10 },
        })
        .catch(() => null);
    } else {
      redirect(`/${locale}/onboarding`);
    }
  }

  return (
    <AskAiProvider>
      <WorkspaceProvider initialAccountId={initialAccountId}>
        <div className="flex h-screen bg-[#F4F1EA] text-[#0E1512]">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar userName={user?.name ?? user?.email ?? null} />
            <main className="flex-1 overflow-y-auto">{children}</main>
          </div>
          <AskAiDrawer />
          <WelcomeBubble userName={user?.name ?? null} />
        </div>
      </WorkspaceProvider>
    </AskAiProvider>
  );
}
