import { setRequestLocale } from 'next-intl/server';
import { Sidebar } from '@/components/app/Sidebar';
import { TopBar } from '@/components/app/TopBar';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { AskAiProvider } from '@/contexts/AskAiContext';
import { AskAiDrawer } from '@/components/ai/AskAiDrawer';

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // The middleware already enforces that an authenticated cookie is present;
  // if the DB row is somehow missing, user is null and the inner page falls
  // back to a default greeting. Each page that needs the Organization uses
  // `getCurrentOrg(user.id)` directly and redirects to /onboarding when none
  // exists — that keeps the layout stable regardless of onboarding state.
  const user = await getCurrentUser().catch(() => null);

  return (
    <AskAiProvider>
      <div className="flex h-screen bg-ink-50">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar userName={user?.name ?? user?.email ?? null} />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
        <AskAiDrawer />
      </div>
    </AskAiProvider>
  );
}
