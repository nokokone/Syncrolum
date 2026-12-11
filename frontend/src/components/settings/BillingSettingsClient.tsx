'use client';

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  Receipt,
  Download,
  Plus,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function BillingSettingsClient() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [billingInfo, setBillingInfo] = useState<any>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await api<{ profile: any }>('/api/syncrolum/settings/business-profile');
        setBillingInfo(res?.profile || {});
      } catch {
        toast('Impossible de charger les informations de facturation', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-teal-700">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  const plan = billingInfo?.plan || 'STARTER';
  const status = billingInfo?.billingStatus || 'ACTIVE';

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-teal-700" />
          <span>Facturation & Consommations</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Suivez votre formule active, votre solde de crédits et vos moyens de paiement.
        </p>
      </div>

      {/* Plan Card */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-teal-800 uppercase tracking-wider">
              Forfait Actuel
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              {status}
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">Syncrolum {plan}</h2>
          <p className="text-xs text-slate-500 mt-1">
            Accès illimité aux modules CRM, Pipelines, AI Studio, Automatisations et Rapports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast('Redirection vers le configurateur de forfaits...', 'info')}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            Changer de forfait
          </button>
        </div>
      </div>

      {/* Wallet Balance Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Solde Portefeuille (Wallet)</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">Recharge automatique</span>
          </div>

          <div className="text-3xl font-extrabold text-slate-900">
            25 000 <span className="text-sm font-medium text-slate-400">FCFA</span>
          </div>

          <p className="text-xs text-slate-500">
            Utilisé pour les consommations d’envois SMS, minutes d’appels téléphoniques et tokens
            d’IA.
          </p>

          <button
            type="button"
            onClick={() => toast('Recharge par Mobile Money / Carte bancaire ouverte', 'info')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
            <span>Recharger le solde (SasPay & Stripe)</span>
          </button>
        </div>

        {/* Moyens de paiement */}
        <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Moyens de Paiement Enregistrés</h3>
            </div>
          </div>

          <div className="p-3 border border-slate-200 rounded-lg flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-6 bg-slate-800 text-white rounded text-[10px] font-bold flex items-center justify-center">
                VISA
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 block">•••• 4242</span>
                <span className="text-[10px] text-slate-400">Expire 12/28</span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
              Par défaut
            </span>
          </div>

          <div className="p-3 border border-slate-200 rounded-lg flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-6 bg-amber-500 text-white rounded text-[10px] font-bold flex items-center justify-center">
                WAVE
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Mobile Money (+225 07...)
                </span>
                <span className="text-[10px] text-slate-400">SasPay Passerelle</span>
              </div>
            </div>
            <span className="text-[10px] font-medium text-slate-400">Secondaire</span>
          </div>
        </div>
      </div>

      {/* Factures récentes */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Receipt className="w-4 h-4 text-teal-700" />
          <span>Historique des Factures</span>
        </h3>

        <div className="divide-y divide-slate-100 text-xs">
          <div className="py-3 flex items-center justify-between">
            <div>
              <span className="font-semibold text-slate-900">Facture #SYN-2026-004</span>
              <span className="text-slate-400 block text-[11px]">
                18 Novembre 2026 • Forfait Pro
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-bold text-slate-900">49 000 FCFA</span>
              <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                Payée
              </span>
              <button
                type="button"
                onClick={() => toast('Téléchargement du reçu PDF...', 'success')}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
