import { setRequestLocale } from 'next-intl/server';
import EmailSuitePage from '@/components/email/EmailSuitePage';

export default async function MjmlEmailStudioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <EmailSuitePage />;
}
