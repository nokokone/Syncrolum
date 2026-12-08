import { setRequestLocale } from 'next-intl/server';
import { DnsAndSmtpDiagnostics } from '@/components/emailStudio/DnsAndSmtpDiagnostics';

export default async function DnsSmtpDiagnosticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="p-4 sm:p-6 lg:p-8 min-h-screen bg-canvas-bg">
      <DnsAndSmtpDiagnostics />
    </main>
  );
}
