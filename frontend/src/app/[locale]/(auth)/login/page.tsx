import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { AuthSplitScreen } from '@/components/auth/AuthSplitScreen';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AuthSplitScreen initialMode="login" />
    </Suspense>
  );
}
