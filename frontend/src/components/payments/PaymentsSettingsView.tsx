'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

interface PaymentsSettingsViewProps {
  orgName?: string;
}

export function PaymentsSettingsView({ orgName = 'Syncrolum' }: PaymentsSettingsViewProps) {
  const [defaultCurrency, setDefaultCurrency] = useState('XOF');
  const [defaultTaxRate, setDefaultTaxRate] = useState(18);
  const [defaultDueDays, setDefaultDueDays] = useState(15);
  const [invoicePrefix, setInvoicePrefix] = useState('FAC');
  const [estimatePrefix, setEstimatePrefix] = useState('DEV');
  const [legalNotice, setLegalNotice] = useState(
    'Société immatriculée au Registre du Commerce et du Crédit Mobilier (RCCM). Tout retard de paiement donnera lieu de plein droit à une indemnité forfaitaire pour frais de recouvrement.',
  );

  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6 max-w-3xl">
      <div>
        <h2 className="text-base font-bold text-slate-900">Paramètres Généraux de Facturation</h2>
        <p className="text-xs text-slate-500">
          Configurez vos préférences de facturation par défaut pour l&apos;ensemble de
          l&apos;organisation {orgName}
        </p>
      </div>

      {saved && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Paramètres de facturation enregistrés avec succès !</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Devise principale du compte
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
            >
              <option value="XOF">XOF (Franc CFA — Sénégal, Côte d&apos;Ivoire...)</option>
              <option value="EUR">EUR (€ — Euro)</option>
              <option value="USD">USD ($ — Dollar américain)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Taux de TVA standard (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={defaultTaxRate}
              onChange={(e) => setDefaultTaxRate(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Délai d&apos;échéance par défaut
            </label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                value={defaultDueDays}
                onChange={(e) => setDefaultDueDays(Number(e.target.value) || 15)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
              <span className="text-slate-500">jours</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Préfixe Factures</label>
            <input
              type="text"
              value={invoicePrefix}
              onChange={(e) => setInvoicePrefix(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono uppercase"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Préfixe Devis</label>
            <input
              type="text"
              value={estimatePrefix}
              onChange={(e) => setEstimatePrefix(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono uppercase"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Mentions légales obligatoires figurant en bas de facture
          </label>
          <textarea
            rows={3}
            value={legalNotice}
            onChange={(e) => setLegalNotice(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200">
          <button
            type="submit"
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Enregistrer les modifications
          </button>
        </div>
      </form>
    </div>
  );
}
