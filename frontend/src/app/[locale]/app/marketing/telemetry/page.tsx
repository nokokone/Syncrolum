import { setRequestLocale } from 'next-intl/server';
import { SequenceTelemetryHub } from '@/components/socialAndSequences/SequenceTelemetryHub';

export default async function WorkflowTelemetryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="p-4 sm:p-6 lg:p-8 min-h-screen bg-canvas-bg">
      <SequenceTelemetryHub />
    </main>
  );
}
