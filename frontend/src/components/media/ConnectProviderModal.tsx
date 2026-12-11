'use client';

import { useState } from 'react';
import { ExternalLink, X, Loader2, CheckCircle2, ShieldCheck, Unlink } from 'lucide-react';

interface ConnectProviderModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: 'CANVA' | 'GOOGLE_DRIVE';
  currentStatus: 'CONNECTED' | 'DISCONNECTED';
  currentEmail?: string | null | undefined;
  onConnect: (provider: 'CANVA' | 'GOOGLE_DRIVE', email?: string) => Promise<void>;
  onDisconnect: (provider: 'CANVA' | 'GOOGLE_DRIVE') => Promise<void>;
}

export function ConnectProviderModal({
  isOpen,
  onClose,
  provider,
  currentStatus,
  currentEmail,
  onConnect,
  onDisconnect,
}: ConnectProviderModalProps) {
  const [email, setEmail] = useState(currentEmail || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isCanva = provider === 'CANVA';
  const providerName = isCanva ? 'Canva' : 'Google Drive';
  const isConnected = currentStatus === 'CONNECTED';

  async function handleToggleConnect() {
    setLoading(true);
    setError(null);
    try {
      if (isConnected) {
        await onDisconnect(provider);
      } else {
        await onConnect(provider, email.trim() || undefined);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la mise à jour de la connexion');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <ExternalLink className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Connexion {providerName}</h2>
              <p className="text-xs text-slate-500">
                Intégration directe avec vos actifs de marque
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-800">{providerName}</span>
                {isConnected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> Connecté
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600">
                    Non connecté
                  </span>
                )}
              </div>
            </div>
            {isConnected && currentEmail && (
              <p className="mt-2 text-xs text-slate-600">
                Compte associé : <span className="font-medium text-slate-900">{currentEmail}</span>
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              {isCanva
                ? 'Exportez directement vos designs Canva vers votre médiathèque Syncrolum pour vos tunnels, sites et campagnes.'
                : 'Synchronisez et importez vos fichiers, photos et documents stockés sur Google Drive en un clic.'}
            </p>
          </div>

          {!isConnected && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email du compte {providerName} (optionnel)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`votre-compte@${isCanva ? 'canva.com' : 'gmail.com'}`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Chiffrement et conformité multi-tenant Syncrolum.</span>
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={handleToggleConnect}
              disabled={loading}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium shadow-sm transition-colors disabled:opacity-50 ${
                isConnected
                  ? 'border border-red-200 bg-white text-red-600 hover:bg-red-50'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }`}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isConnected ? (
                <>
                  <Unlink className="h-4 w-4" />
                  <span>Déconnecter</span>
                </>
              ) : (
                <>
                  <ExternalLink className="h-4 w-4" />
                  <span>Connecter {providerName}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
