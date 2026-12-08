'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Link } from '@/i18n/navigation';

const CODE_LENGTH = 8;
const CODE_ALPHABET = /[ABCDEFGHJKMNPQRSTUVWXYZ23456789]/g;

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get('email') ?? '';
  const prefillCode = searchParams.get('code') ?? '';

  const [email, setEmail] = useState(prefillEmail.toLowerCase().trim());
  const [code, setCode] = useState(prefillCode.toUpperCase().trim());
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function sanitizeCode(raw: string): string {
    return (raw.toUpperCase().match(CODE_ALPHABET) ?? []).join('').slice(0, CODE_LENGTH);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const normalizedCode = sanitizeCode(code);
    if (normalizedCode.length !== CODE_LENGTH) {
      setError('Le code doit contenir exactement 8 caractères.');
      return;
    }

    if (newPassword.length < 10) {
      setError('Le mot de passe doit comporter au moins 10 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          code: normalizedCode,
          newPassword,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        message?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        if (data?.error === 'VERIFICATION_CODE_INVALID') {
          setError('Code de réinitialisation invalide ou déjà utilisé.');
        } else if (data?.error === 'VERIFICATION_CODE_EXPIRED') {
          setError('Ce code a expiré. Veuillez refaire une demande.');
        } else if (data?.error === 'PASSWORD_TOO_SHORT') {
          setError('Le mot de passe est trop court (min. 10 caractères).');
        } else if (data?.error === 'PASSWORD_BANNED') {
          setError('Ce mot de passe est trop courant, veuillez en choisir un plus robuste.');
        } else {
          setError(data?.message || 'Une erreur est survenue lors de la réinitialisation.');
        }
        setLoading(false);
        return;
      }

      setSuccess(true);
    } catch {
      setError('Erreur de connexion au serveur. Réessayez.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-7">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
          <path
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <h1 className="mt-5 text-center text-2xl font-bold text-ink-900">
        Réinitialiser votre mot de passe
      </h1>
      <p className="mt-2 text-center text-sm text-ink-600">
        Saisissez le code reçu par email ainsi que votre nouveau mot de passe.
      </p>

      {success ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-lg border border-success/30 bg-success/5 p-4 text-center text-sm text-success">
            Votre mot de passe a été modifié avec succès !
          </div>
          <Link href="/login" className="btn btn-primary block w-full text-center">
            Se connecter maintenant
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Adresse email</label>
            <input
              required
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              placeholder="votre-email@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Code de réinitialisation (8 caractères)
            </label>
            <input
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
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Nouveau mot de passe
            </label>
            <input
              required
              type="password"
              minLength={10}
              className="input"
              autoComplete="new-password"
              value={newPassword}
              onChange={(ev) => setNewPassword(ev.target.value)}
              placeholder="Min. 10 caractères"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Confirmer le mot de passe
            </label>
            <input
              required
              type="password"
              minLength={10}
              className="input"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(ev) => setConfirmPassword(ev.target.value)}
              placeholder="Répétez le mot de passe"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || code.length !== CODE_LENGTH || newPassword.length < 10}
            className="btn btn-primary w-full"
          >
            {loading ? 'Modification en cours…' : 'Changer mon mot de passe'}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-ink-500">
        <Link href="/login" className="hover:underline">
          ← Retour à la connexion
        </Link>
      </p>
    </div>
  );
}
