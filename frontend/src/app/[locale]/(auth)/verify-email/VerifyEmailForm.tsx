'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { storeCsrfToken } from '@/lib/api';

// 8-char Crockford-base32 code (A-Z minus I/L/O + 2-9).
const CODE_LENGTH = 8;
const CODE_ALPHABET = /[ABCDEFGHJKMNPQRSTUVWXYZ23456789]/g;

export function VerifyEmailForm() {
  const t = useTranslations('auth.verifyEmail');
  const tErr = useTranslations('auth.errors');
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(prefillEmail.toLowerCase().trim());
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [resendCooldown, setResendCooldown] = useState(0);
  const codeInputRef = useRef<HTMLInputElement>(null);

  // Autofocus code when the email came in via ?email=
  useEffect(() => {
    if (prefillEmail && codeInputRef.current) codeInputRef.current.focus();
  }, [prefillEmail]);

  // Resend cooldown ticker (30s)
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setTimeout(() => setResendCooldown((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendCooldown]);

  function sanitizeCode(raw: string): string {
    return (raw.toUpperCase().match(CODE_ALPHABET) ?? []).join('').slice(0, CODE_LENGTH);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedCode = sanitizeCode(code);
    if (normalizedCode.length !== CODE_LENGTH) {
      setError(t('errorFormat'));
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, code: normalizedCode }),
      });

      if (res.status === 429) {
        setError(tErr('rateLimited'));
      } else if (res.status === 400) {
        try {
          const payload = (await res.clone().json()) as { error?: string };
          if (payload?.error === 'VERIFICATION_CODE_EXPIRED') setError(t('errorExpired'));
          else if (payload?.error === 'VERIFICATION_CODE_INVALID') setError(t('errorInvalid'));
          else if (payload?.error === 'VALIDATION_FAILED') setError(t('errorFormat'));
          else setError(tErr('generic'));
        } catch {
          setError(tErr('generic'));
        }
      } else if (!res.ok) {
        setError(tErr('generic'));
      } else {
        // Verify-email response issues the full cookie trio AND returns no
        // csrfToken in body — the CSRF cookie is set server-side. Prime the
        // api() wrapper by fetching /me which echoes the csrf token header
        // on refresh calls, then move the user into onboarding.
        try {
          const me = await fetch('/api/auth/me', { credentials: 'include' });
          const payload = (await me
            .clone()
            .json()
            .catch(() => null)) as {
            csrfToken?: string;
          } | null;
          if (payload?.csrfToken) storeCsrfToken(payload.csrfToken);
        } catch {
          /* non-fatal */
        }
        // Verified: send to onboarding. Full-URL navigation because
        // middleware will add the locale prefix.
        window.location.assign('/app/onboarding');
        return;
      }
    } catch {
      setError(tErr('generic'));
    }
    setLoading(false);
  }

  async function onResend() {
    if (!email || resendState === 'sending' || resendCooldown > 0) return;
    setResendState('sending');
    setError(null);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.toLowerCase().trim() }),
      });
      if (res.status === 429) {
        setError(tErr('rateLimited'));
        setResendState('idle');
      } else {
        // Enumeration-resistant on the server side: always success.
        setResendState('sent');
        setResendCooldown(30);
        window.setTimeout(() => setResendState('idle'), 4000);
      }
    } catch {
      setError(tErr('generic'));
      setResendState('idle');
    }
  }

  return (
    <div className="card p-7">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
          <path
            d="M3 7l9 6 9-6M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h1 className="mt-5 text-center text-2xl font-bold text-ink-900">{t('title')}</h1>
      <p className="mt-2 text-center text-sm text-ink-600">
        {prefillEmail
          ? t.rich('subtitleWithEmail', {
              email: prefillEmail,
              strong: (chunks) => <strong className="text-ink-900">{chunks}</strong>,
            })
          : t('subtitle')}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {!prefillEmail && (
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">{t('email')}</label>
            <input
              required
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">{t('code')}</label>
          <input
            ref={codeInputRef}
            required
            type="text"
            inputMode="text"
            autoComplete="one-time-code"
            spellCheck={false}
            autoCapitalize="characters"
            maxLength={CODE_LENGTH}
            placeholder="XXXXXXXX"
            className="input text-center font-mono text-2xl tracking-[0.5em] uppercase"
            value={code}
            onChange={(ev) => setCode(sanitizeCode(ev.target.value))}
          />
          <p className="mt-2 text-xs text-ink-500">{t('codeHelp')}</p>
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || code.length !== CODE_LENGTH}
          className="btn btn-primary w-full"
        >
          {loading ? t('submitting') : t('submit')}
        </button>
      </form>

      <div className="mt-6 border-t border-ink-100 pt-5 text-center text-sm text-ink-600">
        <p>{t('didntReceive')}</p>
        {resendState === 'sent' ? (
          <p className="mt-2 text-success">{t('resendSent')}</p>
        ) : (
          <button
            type="button"
            onClick={onResend}
            disabled={!email || resendState === 'sending' || resendCooldown > 0}
            className="mt-2 text-sm font-medium text-brand-700 hover:underline disabled:text-ink-400 disabled:no-underline"
          >
            {resendState === 'sending'
              ? t('resendSending')
              : resendCooldown > 0
                ? t('resendCooldown', { seconds: resendCooldown })
                : t('resend')}
          </button>
        )}
      </div>

      <p className="mt-5 text-center text-xs text-ink-500">
        <Link href="/login" className="hover:underline">
          {t('backToLogin')}
        </Link>
      </p>
    </div>
  );
}
