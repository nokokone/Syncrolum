import { WavePayTerminal } from '@/components/lot5/WavePayTerminal';

interface PayPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicPayPage({ params }: PayPageProps) {
  const { slug } = await params;
  const normalizedInvoice = slug.toUpperCase().startsWith('INV-')
    ? slug.toUpperCase()
    : 'INV-2024-00892';

  return (
    <main className="min-h-screen bg-canvas-bg pt-6 pb-12">
      <WavePayTerminal locationId="loc_abj_med_01" invoiceNumber={normalizedInvoice} />
    </main>
  );
}
