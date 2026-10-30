import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { VerifyEmailForm } from './VerifyEmailForm';

export default async function VerifyEmailPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
