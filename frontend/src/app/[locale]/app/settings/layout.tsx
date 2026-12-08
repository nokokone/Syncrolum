import { setRequestLocale } from 'next-intl/server';
import { SettingsSidebar } from '@/components/settings/SettingsSidebar';

export default async function SubAccountSettingsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-[#F4F1EA] text-[#0E1512]">
      <SettingsSidebar locale={locale} />
      <main className="flex-1 overflow-y-auto max-h-[calc(100vh-4rem)] p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
