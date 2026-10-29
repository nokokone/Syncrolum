'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';

export function OnboardingForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    try {
      // Use the izikit api() wrapper so CSRF + auto-refresh are handled.
      await api('/api/syncrolum/onboarding', {
        method: 'POST',
        body: {
          name: String(form.get('name') || '').trim(),
          orgName: String(form.get('orgName') || '').trim(),
        },
      });
      // Full-URL redirect so we land on the correct locale-prefixed dashboard
      // path without next-intl double-prefixing (defensive).
      const locale = window.location.pathname.split('/')[1] || 'fr';
      window.location.assign(`/${locale}/app/dashboard`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setError('Session expirée. Reconnectez-vous puis réessayez.');
        } else if (err.status === 400) {
          setError("Nom ou nom d'entreprise invalide.");
        } else {
          setError('Une erreur est survenue. Réessayez.');
        }
      } else {
        setError('Impossible de joindre le serveur. Vérifiez votre connexion.');
      }
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 px-4">
      <div className="card w-full max-w-md p-7">
        <h1 className="text-2xl font-bold text-ink-900">Bienvenue dans Syncrolum</h1>
        <p className="mt-2 text-sm text-ink-600">
          Deux dernières infos et vous êtes prêt(e) à démarrer votre essai de 14 jours.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Votre nom</label>
            <input required name="name" type="text" className="input" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Nom de votre entreprise
            </label>
            <input required name="orgName" type="text" className="input" />
          </div>

          {error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Création…' : 'Entrer dans mon espace'}
          </button>
        </form>
      </div>
    </div>
  );
}
