import { setRequestLocale } from 'next-intl/server';
import FormationsModulePage from '@/components/lms/FormationsModulePage';

export default async function LmsMainPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <FormationsModulePage />;
}
