'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';

interface ConnectAdModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProvider?: 'GOOGLE_ADS' | 'FACEBOOK_ADS';
  onConnected: () => void;
}

export function ConnectAdModal({
  isOpen,
  onClose,
  defaultProvider = 'GOOGLE_ADS',
  onConnected,
}: ConnectAdModalProps) {
  const [provider, setProvider] = useState<'GOOGLE_ADS' | 'FACEBOOK_ADS'>(defaultProvider);
  const [accountName, setAccountName] = useState('');
  const [accountId, setAccountId] = useState('');
  const [currency, setCurrency] = useState('XOF');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountName.trim() || !accountId.trim()) {
      setError('Veuillez renseigner le nom et l’identifiant du compte.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const csrf = typeof window !== 'undefined' ? localStorage.getItem('syncrolum_csrf') || '' : '';
      const res = await fetch('/api/syncrolum/reports/ads/connections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          provider,
          accountName: accountName.trim(),
          accountId: accountId.trim(),
          currency,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Erreur lors de la connexion du compte.');
      }

      onConnected();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={isOpen} onClose={onClose} title="Connecter un compte publicitaire" maxWidth="md">
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {error && (
          <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Plateforme publicitaire
          </label>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setProvider('GOOGLE_ADS')}
              className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold transition ${
                provider === 'GOOGLE_ADS'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-teal-600 text-white font-bold text-[10px]">
                G
              </span>
              Google Ads
            </button>
            <button
              type="button"
              onClick={() => setProvider('FACEBOOK_ADS')}
              className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold transition ${
                provider === 'FACEBOOK_ADS'
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-teal-600 text-white font-bold text-[10px]">
                f
              </span>
              Facebook Ads
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Nom du compte
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Syncrolum CI — Acquisition"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Identifiant du compte client (Account ID)
          </label>
          <input
            type="text"
            required
            placeholder={provider === 'GOOGLE_ADS' ? 'Ex: 123-456-7890' : 'Ex: act_9876543210'}
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Devise de facturation
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="XOF">XOF (Franc CFA)</option>
            <option value="EUR">EUR (€ Euro)</option>
            <option value="USD">USD ($ Dollar US)</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-50"
          >
            {loading ? 'Connexion en cours...' : 'Enregistrer la connexion'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
