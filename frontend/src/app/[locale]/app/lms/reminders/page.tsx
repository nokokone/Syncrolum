import { setRequestLocale } from 'next-intl/server';
import { WhatsAppReminderAutomator } from '@/components/part6/community/WhatsAppReminderAutomator';

export default async function LmsRemindersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="p-4 sm:p-6 lg:p-8 min-h-screen bg-canvas-bg">
      <WhatsAppReminderAutomator />
    </main>
  );
}
