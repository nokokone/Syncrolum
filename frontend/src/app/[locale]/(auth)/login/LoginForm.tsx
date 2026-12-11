'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { storeCsrfToken } from '@/lib/api';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const tErr = useTranslations('auth.errors');
  const searchParams = useSearchParams();
  // `next` from middleware already carries the locale prefix (/fr/app/...),
  // so we bypass next-intl's localized router by using window.location.assign
  // on success. Default to the locale-less /app/dashboard — the next-intl
  // router then prefixes the current locale correctly.
  const rawNext = searchParams.get('next');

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
        // Store CSRF token returned by the login response so subsequent
        // mutating calls (onboarding, settings, …) can attach it as
        // x-csrf-token. The izikit `api()` wrapper reads it from localStorage.
        try {
          const payload = (await res.clone().json()) as { csrfToken?: string };
          if (payload?.csrfToken) storeCsrfToken(payload.csrfToken);
        } catch {
          /* ignore — the fallback cookie is still set by the server */
        }
        // V25 fix : navigation plein URL systématique (pas de `router.push
        // + router.refresh` qui créait une race — le refresh écrasait le
        // push, obligeant l'utilisateur à cliquer 2-3 fois). Comme la
        // middleware ajoute le préfixe locale aux paths sans préfixe, on
        // laisse le browser suivre le Set-Cookie dans tous les cas.
        const target = rawNext && rawNext.startsWith('/') ? rawNext : '/app/dashboard';
        window.location.assign(target);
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

      <div className="mt-6">
        <SocialAuthButtons mode="login" {...(rawNext ? { next: rawNext } : {})} />
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-4">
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
