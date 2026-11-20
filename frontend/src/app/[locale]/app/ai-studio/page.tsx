import { redirect } from 'next/navigation';

export default async function AIStudioPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/app/ai-agents`);
}
