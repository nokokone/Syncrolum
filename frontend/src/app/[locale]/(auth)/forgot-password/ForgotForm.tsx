'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export function ForgotForm() {
  const t = useTranslations('auth.forgot');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const emailVal = String(form.get('email') || '')
      .trim()
      .toLowerCase();
    setSubmittedEmail(emailVal);

    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailVal }),
      });
    } catch {
      /* intentionally silent — we always claim "sent" to avoid email enumeration */
    }
    // The /api/auth/forgot-password route is timing-attack hardened upstream.
    setSent(true);
    setLoading(false);
  }

  return (
    <div className="card p-7">
      <h1 className="text-2xl font-bold text-ink-900">{t('title')}</h1>
      <p className="mt-2 text-sm text-ink-600">{t('subtitle')}</p>

      {sent ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-lg border border-success/30 bg-success/5 p-4 text-sm text-success text-center">
            {t('sent')}
          </div>
          <p className="text-xs text-ink-600 text-center">
            Vous avez reçu un code de réinitialisation par email ?
          </p>
          <Link
            href={`/reset-password${submittedEmail ? `?email=${encodeURIComponent(submittedEmail)}` : ''}`}
            className="btn btn-primary block w-full text-center"
          >
            Saisir mon code de réinitialisation
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">{t('email')}</label>
            <input required name="email" type="email" className="input" autoComplete="email" />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? t('submitting') : t('submit')}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          ← {t('backToLogin')}
        </Link>
      </p>
    </div>
  );
}
