'use client';

import React, { useState, useEffect, useTransition } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Zap,
  AlertTriangle,
  CheckCircle,
  CreditCard,
  Smartphone,
  ShieldCheck,
  History,
  Sliders,
  DollarSign,
  Loader2,
} from 'lucide-react';
import {
  fetchWalletOverview,
  updateWalletAutoRecharge,
  topUpWallet,
  type WalletOverviewData,
} from '@/app/actions/wallet';

interface WalletManagementProps {
  organizationId: string;
}

export function WalletManagement({ organizationId }: WalletManagementProps) {
  const [data, setData] = useState<WalletOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Top-Up Modal State
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState<number>(10000);
  const [paymentMethod, setPaymentMethod] = useState<
    'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'STRIPE'
  >('WAVE');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isPending, startTransition] = useTransition();

  // Auto-Recharge State
  const [autoRecharge, setAutoRecharge] = useState({
    enabled: false,
    threshold: 2000,
    amount: 10000,
  });

  const loadData = async () => {
    setLoading(true);
    const res = await fetchWalletOverview(organizationId);
    if (res.success && res.data) {
      setData(res.data);
      setAutoRecharge({
        enabled: res.data.wallet.autoRechargeEnabled,
        threshold: res.data.wallet.thresholdCents,
        amount: res.data.wallet.rechargeAmountCents,
      });
      setError(null);
    } else {
      setError(res.error || 'Impossible de charger le portefeuille.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [organizationId]);

  const handleTopUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await topUpWallet({
        organizationId,
        amountCents: topUpAmount,
        paymentMethod,
        phoneNumber: phoneNumber.trim() || undefined,
      });

      if (res.success) {
        setSuccessMsg(
          `Portefeuille rechargé avec succès (+${(topUpAmount / 100).toLocaleString('fr-FR')} XOF)`,
        );
        setIsTopUpOpen(false);
        loadData();
        setTimeout(() => setSuccessMsg(null), 5000);
      } else {
        setError(res.error || 'Échec de la recharge.');
      }
    });
  };

  const handleSaveAutoRecharge = () => {
    startTransition(async () => {
      const res = await updateWalletAutoRecharge(organizationId, {
        autoRechargeEnabled: autoRecharge.enabled,
        thresholdCents: autoRecharge.threshold,
        rechargeAmountCents: autoRecharge.amount,
      });

      if (res.success) {
        setSuccessMsg("Paramètres d'auto-recharge enregistrés.");
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setError(res.error || "Erreur lors de l'enregistrement.");
      }
    });
  };

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const isLowBalance = (data?.wallet.balanceCents ?? 0) <= (data?.wallet.thresholdCents ?? 2000);

  return (
    <div className="space-y-6">
      {/* Messages d'alerte / succès */}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 p-4 text-sm font-medium text-red-800">
          <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Cartes d'en-tête : Solde & Auto-Recharge */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Carte Solde Principal */}
        <div className="md:col-span-2 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-6 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 -mt-8 -mr-8 h-48 w-48 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-blue-500/20 p-2 text-blue-400">
                <Wallet className="h-6 w-6" />
              </div>
              <span className="text-sm font-medium text-slate-300">
                Portefeuille Virtuel Prépayé
              </span>
            </div>
            {isLowBalance && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" /> Solde Faible
              </span>
            )}
          </div>

          <div className="mt-4">
            <div className="text-4xl font-extrabold tracking-tight text-white">
              {data?.wallet.formattedBalance}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Débité automatiquement à l'usage des SMS, emails marketing et requêtes IA.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => setIsTopUpOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-500 transition-colors"
            >
              <Zap className="h-4 w-4" /> Recharger le Compte
            </button>
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 transition-colors border border-slate-700"
            >
              <RefreshCw className="h-4 w-4" /> Actualiser
            </button>
          </div>
        </div>

        {/* Configuration Auto-Recharge */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-5 w-5 text-teal-600" />
              <h3 className="font-semibold text-slate-800">Auto-Recharge</h3>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoRecharge.enabled}
                onChange={(e) => setAutoRecharge({ ...autoRecharge, enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Recharge automatiquement vos crédits dès que le solde franchit un seuil de sécurité.
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Seuil d'alerte (XOF)</label>
              <input
                type="number"
                value={autoRecharge.threshold}
                onChange={(e) =>
                  setAutoRecharge({ ...autoRecharge, threshold: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">
                Montant de recharge (XOF)
              </label>
              <input
                type="number"
                value={autoRecharge.amount}
                onChange={(e) =>
                  setAutoRecharge({ ...autoRecharge, amount: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          <button
            onClick={handleSaveAutoRecharge}
            disabled={isPending}
            className="mt-4 w-full rounded-lg bg-slate-100 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
          >
            {isPending ? 'Sauvegarde...' : 'Enregistrer la règle'}
          </button>
        </div>
      </div>

      {/* Grille Tarifaire SaaS Mode (Marge et Transparence) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-emerald-600" /> Grille Tarifaire à l'Usage (SaaS Mode)
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Tarifs appliqués sur les micro-consommations sans engagement d'abonnement.
        </p>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              SMS Direct
            </span>
            <div className="mt-2 text-xl font-bold text-slate-900">60 XOF</div>
            <span className="text-xs text-slate-500">par segment (160 car.)</span>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Email Marketing
            </span>
            <div className="mt-2 text-xl font-bold text-slate-900">3 XOF</div>
            <span className="text-xs text-slate-500">par email envoyé</span>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Requête IA Copilot
            </span>
            <div className="mt-2 text-xl font-bold text-slate-900">15 XOF</div>
            <span className="text-xs text-slate-500">par 1 000 tokens</span>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Génération Image
            </span>
            <div className="mt-2 text-xl font-bold text-slate-900">500 XOF</div>
            <span className="text-xs text-slate-500">par image HD générée</span>
          </div>
        </div>
      </div>

      {/* Grand Livre Comptable (Ledger Transactions) */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-blue-600" />
            <h3 className="font-semibold text-slate-800">
              Historique des Transactions (Grand Livre)
            </h3>
          </div>
          <span className="text-xs text-slate-500">50 dernières écritures</span>
        </div>

        {!data?.transactions || data.transactions.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm">Aucune transaction enregistrée pour l'instant.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Service</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString('fr-FR')}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      {tx.type === 'CREDIT' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                          <ArrowDownLeft className="h-3 w-3" /> Recharge
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          <ArrowUpRight className="h-3 w-3" /> Débit
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-xs text-slate-700">
                      {tx.serviceCategory}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                      {tx.description}
                    </td>
                    <td
                      className={`px-6 py-3.5 text-right font-semibold text-xs whitespace-nowrap ${
                        tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.formattedAmount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Recharge Instantanée */}
      {isTopUpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900">Recharger le Portefeuille</h3>
              </div>
              <button
                onClick={() => setIsTopUpOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleTopUpSubmit} className="mt-4 space-y-5">
              {/* Montants Prédéfinis */}
              <div>
                <label className="text-xs font-medium text-slate-700">Choisissez un montant</label>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[5000, 10000, 25000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTopUpAmount(amt)}
                      className={`rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                        topUpAmount === amt
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      {(amt / 100).toLocaleString('fr-FR')} XOF
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode de Paiement */}
              <div>
                <label className="text-xs font-medium text-slate-700">Moyen de paiement</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('WAVE')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-all ${
                      paymentMethod === 'WAVE'
                        ? 'border-cyan-500 bg-cyan-50 text-cyan-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 text-cyan-600" /> Wave Mobile Money
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ORANGE_MONEY')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-all ${
                      paymentMethod === 'ORANGE_MONEY'
                        ? 'border-orange-500 bg-orange-50 text-orange-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 text-orange-600" /> Orange Money
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('MTN_MOMO')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-all ${
                      paymentMethod === 'MTN_MOMO'
                        ? 'border-yellow-500 bg-yellow-50 text-yellow-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 text-yellow-600" /> MTN MoMo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('STRIPE')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-all ${
                      paymentMethod === 'STRIPE'
                        ? 'border-teal-500 bg-teal-50 text-slate-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-teal-600" /> Carte Bancaire
                  </button>
                </div>
              </div>

              {/* Champ Numéro Mobile Money */}
              {paymentMethod !== 'STRIPE' && (
                <div>
                  <label className="text-xs font-medium text-slate-700">
                    Numéro Mobile Money (format international)
                  </label>
                  <input
                    type="tel"
                    placeholder="+225 07 00 00 00 00"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              )}

              {/* Bouton de confirmation */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTopUpOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirmer et Payer {(topUpAmount / 100).toLocaleString('fr-FR')} XOF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
