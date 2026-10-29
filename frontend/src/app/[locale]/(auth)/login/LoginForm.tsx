'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { useSearchParams } from 'next/navigation';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const tErr = useTranslations('auth.errors');
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') || '/app/dashboard';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(form.get('email') || '')
            .trim()
            .toLowerCase(),
          password: String(form.get('password') || ''),
        }),
      });

      if (res.status === 429) setError(tErr('rateLimited'));
      else if (res.status === 400 || res.status === 401) setError(tErr('invalidCredentials'));
      else if (res.status === 403)
        setError('Compte non vérifié ou suspendu. Vérifiez votre email ou contactez le support.');
      else if (!res.ok) setError(tErr('generic'));
      else {
        router.push(next);
        router.refresh();
        return;
      }
    } catch {
      setError(tErr('generic'));
    }
    setLoading(false);
  }

  return (
    <div className="card p-7">
      <h1 className="text-2xl font-bold text-ink-900">{t('title')}</h1>
      <p className="mt-2 text-sm text-ink-600">{t('subtitle')}</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">{t('email')}</label>
          <input required name="email" type="email" className="input" autoComplete="email" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">{t('password')}</label>
          <input
            required
            name="password"
            type="password"
            className="input"
            autoComplete="current-password"
          />
          <div className="mt-2 text-right">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-brand-700 hover:underline"
            >
              {t('forgot')}
            </Link>
          </div>
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? t('submitting') : t('submit')}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-600">
        {t('noAccount')}{' '}
        <Link href="/signup" className="font-medium text-brand-700 hover:underline">
          {t('signupLink')}
        </Link>
      </p>
    </div>
  );
}
