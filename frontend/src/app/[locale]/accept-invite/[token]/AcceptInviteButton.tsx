'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';

export function AcceptInviteButton({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onAccept() {
    setLoading(true);
    setError(null);
    try {
      await api(`/api/public/invitations/${encodeURIComponent(token)}/accept`, {
        method: 'POST',
      });
      // Hard navigation so the server reads the fresh membership on first paint.
      window.location.assign('/app/dashboard');
    } catch (e) {
      let msg = "Impossible d'accepter l'invitation.";
      if (e instanceof ApiError) {
        if (e.code === 'INVITE_EXPIRED') msg = 'Ce lien a expiré. Demandez-en un nouveau.';
        else if (e.code === 'WRONG_ACCOUNT')
          msg = 'Vous êtes connecté avec le mauvais compte email.';
        else if (e.code === 'INVITE_ALREADY_ACCEPTED') msg = 'Invitation déjà acceptée.';
      }
      setError(msg);
    }
    setLoading(false);
  }

  return (
    <div className="mt-6 space-y-3">
      {error && (
        <p className="rounded-md bg-danger/10 px-3 py-2 text-left text-sm text-danger">{error}</p>
      )}
      <button
        type="button"
        onClick={onAccept}
        disabled={loading}
        className="btn btn-primary w-full"
      >
        {loading ? 'Acceptation…' : "Rejoindre l'organisation"}
      </button>
    </div>
  );
}
