import { setRequestLocale } from 'next-intl/server';
import { AuthSplitScreen } from '@/components/auth/AuthSplitScreen';

export default async function DirectRegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AuthSplitScreen initialMode="signup" />;
}
