import { setRequestLocale } from 'next-intl/server';
import { AIAgentsClient } from './AIAgentsClient';

export default async function AIAgentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AIAgentsClient />;
}
