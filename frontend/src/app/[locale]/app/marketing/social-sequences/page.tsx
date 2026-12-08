import { setRequestLocale } from 'next-intl/server';
import SocialAndSequencesPage from '@/components/socialAndSequences/SocialAndSequencesPage';

export default async function SocialSequencesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SocialAndSequencesPage />;
}
