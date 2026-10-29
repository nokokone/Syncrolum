import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { LoginForm } from './LoginForm';

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Suspense required because LoginForm reads ?next= via useSearchParams().
  // Without the boundary, Next's static-prerender bails.
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
