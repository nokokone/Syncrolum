'use client';

import React, { useState } from 'react';
import { X, Layers, Loader2, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface CreatePoolModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreatePoolModal({ isOpen, onClose, onSuccess }: CreatePoolModalProps) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [trackingOption, setTrackingOption] = useState<'ALL_VISITORS' | 'PPC_SEARCH' | 'DIRECT'>('ALL_VISITORS');
  const [poolSize, setPoolSize] = useState(4);
  const [forwardingNumber, setForwardingNumber] = useState('');
  const [whisperMessage, setWhisperMessage] = useState('Appel provenant du pool web');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !forwardingNumber.trim()) {
      toast('Veuillez remplir tous les champs obligatoires', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api('/api/syncrolum/settings/phone/pools', {
        method: 'POST',
        body: {
          name: name.trim(),
          trackingOption,
          poolSize,
          forwardingNumber: forwardingNumber.trim(),
          whisperMessage: whisperMessage.trim() || undefined,
        },
      });

      toast('Pool de numéros créé avec succès !', 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création du pool', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Ajouter un pool de numéros</h3>
              <p className="text-xs text-slate-500">
                Attribuez dynamiquement un numéro unique à chaque visiteur pour tracker la source exacte des appels.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nom du pool *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Pool Campagne Google Ads"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Option de suivi *
            </label>
            <select
              value={trackingOption}
              onChange={(e) => setTrackingOption(e.target.value as any)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              <option value="ALL_VISITORS">Tous les visiteurs (Suivi complet du site)</option>
              <option value="PPC_SEARCH">Recherche payante uniquement (Google & Meta Ads)</option>
              <option value="DIRECT">Trafic direct uniquement</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Taille du pool (Numéros)
              </label>
              <select
                value={poolSize}
                onChange={(e) => setPoolSize(parseInt(e.target.value, 10))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value={2}>2 numéros</option>
                <option value={4}>4 numéros (Recommandé)</option>
                <option value={6}>6 numéros</option>
                <option value={8}>8 numéros</option>
                <option value={10}>10 numéros</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Numéro de transfert *
              </label>
              <input
                type="tel"
                required
                placeholder="+225 07..."
                value={forwardingNumber}
                onChange={(e) => setForwardingNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Message chuchoté (Whisper Message)
            </label>
            <input
              type="text"
              placeholder="Message lu à votre agent avant la mise en relation"
              value={whisperMessage}
              onChange={(e) => setWhisperMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Ex: « Appel entrant provenant du tunnel capture »
            </p>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Création en cours...</span>
                </>
              ) : (
                <span>Créer le pool</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
