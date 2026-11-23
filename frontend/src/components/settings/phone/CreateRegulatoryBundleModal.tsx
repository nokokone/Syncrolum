'use client';

import React, { useState } from 'react';
import { X, FileText, Loader2, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface CreateRegulatoryBundleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateRegulatoryBundleModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateRegulatoryBundleModalProps) {
  const { toast } = useToast();
  const [friendlyName, setFriendlyName] = useState('');
  const [countryCode, setCountryCode] = useState('CI');
  const [numberType, setNumberType] = useState<'LOCAL' | 'MOBILE' | 'TOLL_FREE'>('LOCAL');
  const [businessName, setBusinessName] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendlyName.trim() || !businessName.trim() || !addressLine.trim() || !city.trim()) {
      toast('Veuillez renseigner tous les champs obligatoires', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api('/api/syncrolum/settings/phone/regulatory', {
        method: 'POST',
        body: {
          friendlyName: friendlyName.trim(),
          countryCode,
          numberType,
          businessName: businessName.trim(),
          addressLine: addressLine.trim(),
          city: city.trim(),
          postalCode: postalCode.trim() || '00000',
        },
      });

      toast('Dossier réglementaire soumis avec succès !', 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création du dossier', 'error');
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
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Nouveau dossier réglementaire KYC</h3>
              <p className="text-xs text-slate-500">
                Fournissez vos informations légales pour activer des numéros locaux soumis à réglementation.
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
              Nom convivial du dossier *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Siège Abidjan - Dossier 2026"
              value={friendlyName}
              onChange={(e) => setFriendlyName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pays de rattachement *
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="CI">🇨🇮 Côte d’Ivoire (+225)</option>
                <option value="FR">🇫🇷 France (+33)</option>
                <option value="SN">🇸🇳 Sénégal (+221)</option>
                <option value="BE">🇧🇪 Belgique (+32)</option>
                <option value="CH">🇨🇭 Suisse (+41)</option>
                <option value="US">🇺🇸 États-Unis (+1)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Type de numéro ciblé *
              </label>
              <select
                value={numberType}
                onChange={(e) => setNumberType(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="LOCAL">Local (Fixe de zone)</option>
                <option value="MOBILE">Mobile</option>
                <option value="TOLL_FREE">Numéro vert</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Raison sociale légale de l’entreprise *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Syncrolum Technologies SARL"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Adresse physique légale *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Boulevard de la République, Immeuble Horizon"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ville *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Abidjan"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Code postal
              </label>
              <input
                type="text"
                placeholder="Ex: 01 BP 1000"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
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
                  <span>Soumission...</span>
                </>
              ) : (
                <span>Soumettre le dossier</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
