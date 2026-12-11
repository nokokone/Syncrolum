'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';

export function SignupForm() {
  const t = useTranslations('auth.signup');
  const tErr = useTranslations('auth.errors');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const email = String(form.get('email') || '')
      .trim()
      .toLowerCase();
    const password = String(form.get('password') || '');

    if (password.length < 12) {
      setError(tErr('weakPassword'));
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.status === 429) {
        setError(tErr('rateLimited'));
      } else if (res.status === 400) {
        // Password policy or validation error. Clone response body to get specific code.
        try {
          const payload = await res.clone().json();
          if (payload?.error === 'PASSWORD_BANNED')
            setError('Ce mot de passe est trop commun. Choisissez-en un autre.');
          else if (payload?.error === 'PASSWORD_TOO_SHORT') setError(tErr('weakPassword'));
          else if (payload?.error === 'PASSWORD_PWNED')
            setError('Ce mot de passe apparaît dans une fuite de données. Choisissez-en un autre.');
          else setError(tErr('generic'));
        } catch {
          setError(tErr('generic'));
        }
      } else if (!res.ok) {
        setError(tErr('generic'));
      } else {
        // Enumeration-resistant: always same success message.
        setSentTo(email);
        return;
      }
    } catch {
      setError(tErr('generic'));
    }
    setLoading(false);
  }

  if (sentTo) {
    const verifyHref = `/verify-email?email=${encodeURIComponent(sentTo)}`;
    return (
      <div className="card p-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
            <path
              d="M3 7l9 6 9-6M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="mt-5 text-xl font-bold text-ink-900">Vérifiez votre boîte mail</h1>
        <p className="mt-2 text-sm text-ink-600">
          Nous venons d'envoyer un <strong>code à 8 caractères</strong> à <strong>{sentTo}</strong>.
          Entrez-le sur l'écran suivant pour activer votre compte et démarrer votre essai gratuit.
        </p>
        <Link href={verifyHref} className="btn btn-primary mt-6 w-full">
          Saisir mon code
        </Link>
        <p className="mt-5 text-xs text-ink-500">
          Pas reçu ? Vérifiez vos spams. Vous pourrez renvoyer un code sur l'écran suivant.
        </p>
        <Link href="/login" className="mt-4 inline-block text-xs text-ink-500 hover:underline">
          Retour à la connexion
        </Link>
      </div>
    );
  }

  return (
    <div className="card p-7">
      <h1 className="text-2xl font-bold text-ink-900">{t('title')}</h1>
      <p className="mt-2 text-sm text-ink-600">{t('subtitle')}</p>

      <div className="mt-6">
        <SocialAuthButtons mode="signup" />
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
            minLength={12}
            className="input"
            autoComplete="new-password"
          />
          <p className="mt-1 text-xs text-ink-500">
            Minimum 12 caractères. Évitez les mots de passe courants.
          </p>
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? t('submitting') : t('submit')}
        </button>
      </form>

      <p className="mt-5 text-xs text-ink-500">{t('terms')}</p>

      <p className="mt-5 text-center text-sm text-ink-600">
        {t('haveAccount')}{' '}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          {t('loginLink')}
        </Link>
      </p>
    </div>
  );
}
