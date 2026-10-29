import { setRequestLocale } from 'next-intl/server';
import { ForgotForm } from './ForgotForm';

export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ForgotForm />;
}
