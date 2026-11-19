'use client';

import React, { useState, useEffect, useTransition } from 'react';
import {
  Wallet,
  ArrowUpRight,
  Settings,
  CreditCard,
  Smartphone,
  Zap,
  History,
  MessageSquare,
  Bot,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import {
  fetchWalletOverview,
  updateWalletAutoRecharge,
  topUpWallet,
} from '@/app/actions/wallet';

// Types pour le Grand Livre
export type TransactionCategory = 'SMS' | 'AI_TEXT' | 'TOPUP' | 'EMAIL' | 'AI_IMAGE' | 'WHATSAPP';
export type TransactionType = 'CREDIT' | 'DEBIT';

export interface LedgerEntry {
  id: string;
  date: string;
  type: TransactionType;
  category: TransactionCategory;
  description: string;
  amount: number;
}

interface WalletDashboardProps {
  organizationId?: string | undefined;
}

export default function WalletDashboard({ organizationId }: WalletDashboardProps) {
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [autoRecharge, setAutoRecharge] = useState(true);
  const [rechargeThreshold, setRechargeThreshold] = useState(2000);
  const [rechargeAmount, setRechargeAmount] = useState(10000);

  // Solde et historique avec valeurs par défaut FinTech
  const [balanceCents, setBalanceCents] = useState<number>(14500);
  const [ledgerHistory, setLedgerHistory] = useState<LedgerEntry[]>([
    {
      id: 'txn_9',
      date: "Aujourd'hui, 10:45",
      type: 'DEBIT',
      category: 'AI_TEXT',
      description: 'Génération Script Email (Claude 3)',
      amount: -45,
    },
    {
      id: 'txn_8',
      date: "Aujourd'hui, 10:42",
      type: 'DEBIT',
      category: 'SMS',
      description: 'SMS de Bienvenue vers +225 01...',
      amount: -60,
    },
    {
      id: 'txn_7',
      date: 'Hier, 14:30',
      type: 'DEBIT',
      category: 'SMS',
      description: 'Relance 48h vers +225 05...',
      amount: -60,
    },
    {
      id: 'txn_6',
      date: 'Hier, 09:00',
      type: 'CREDIT',
      category: 'TOPUP',
      description: 'Recharge automatique Mobile Money (Wave)',
      amount: 10000,
    },
    {
      id: 'txn_5',
      date: '14 Nov, 18:20',
      type: 'DEBIT',
      category: 'AI_TEXT',
      description: 'Qualification Lead (DeepSeek)',
      amount: -30,
    },
  ]);

  // États de transaction et formulaires
  const [selectedTopUpAmount, setSelectedTopUpAmount] = useState<number>(10000);
  const [selectedChannel, setSelectedChannel] = useState<'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'STRIPE'>('WAVE');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notification, setNotification] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Chargement des données réelles si organisationId est fourni
  useEffect(() => {
    if (!organizationId) return;

    let isMounted = true;
    fetchWalletOverview(organizationId).then((res) => {
      if (!isMounted || !res.success || !res.data) return;
      const w = res.data.wallet;
      setBalanceCents(w.balanceCents);
      setAutoRecharge(w.autoRechargeEnabled);
      setRechargeThreshold(w.thresholdCents);
      setRechargeAmount(w.rechargeAmountCents);

      if (res.data.transactions && res.data.transactions.length > 0) {
        const mapped: LedgerEntry[] = res.data.transactions.map((tx) => {
          let category: TransactionCategory = 'SMS';
          if (tx.serviceCategory === 'AI_TEXT' || tx.serviceCategory === 'AI_IMAGE') category = 'AI_TEXT';
          else if (tx.type === 'CREDIT') category = 'TOPUP';

          return {
            id: tx.id,
            date: new Date(tx.createdAt).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            }),
            type: tx.type,
            category,
            description: tx.description,
            amount: tx.type === 'CREDIT' ? tx.amountCents : -tx.amountCents,
          };
        });
        setLedgerHistory(mapped);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [organizationId]);

  // Fonction de formatage en XOF
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('fr-CI', {
      style: 'currency',
      currency: 'XOF',
      maximumFractionDigits: 0,
    }).format(cents);
  };

  // Icônes dynamiques par catégorie
  const getCategoryIcon = (category: TransactionCategory) => {
    switch (category) {
      case 'SMS':
        return <MessageSquare size={16} className="text-blue-500" />;
      case 'AI_TEXT':
      case 'AI_IMAGE':
        return <Bot size={16} className="text-purple-500" />;
      case 'TOPUP':
        return <Wallet size={16} className="text-emerald-500" />;
      default:
        return <Zap size={16} className="text-indigo-500" />;
    }
  };

  const handleToggleAutoRecharge = () => {
    const nextVal = !autoRecharge;
    setAutoRecharge(nextVal);

    if (organizationId) {
      startTransition(async () => {
        await updateWalletAutoRecharge(organizationId, {
          autoRechargeEnabled: nextVal,
          thresholdCents: rechargeThreshold,
          rechargeAmountCents: rechargeAmount,
        });
      });
    }
  };

  const handleConfirmTopUp = () => {
    startTransition(async () => {
      if (organizationId) {
        const res = await topUpWallet({
          organizationId,
          amountCents: selectedTopUpAmount,
          paymentMethod: selectedChannel,
          phoneNumber: phoneNumber.trim() || undefined,
        });

        if (res.success && res.newBalanceCents !== undefined) {
          setBalanceCents(res.newBalanceCents);
          setLedgerHistory((prev) => [
            {
              id: `txn_${Date.now().toString().slice(-4)}`,
              date: "Aujourd'hui, " + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
              type: 'CREDIT',
              category: 'TOPUP',
              description: `Recharge automatique Mobile Money (${selectedChannel})`,
              amount: selectedTopUpAmount,
            },
            ...prev,
          ]);
        }
      } else {
        // En mode démo local
        setBalanceCents((prev) => prev + selectedTopUpAmount);
        setLedgerHistory((prev) => [
          {
            id: `txn_${Date.now().toString().slice(-4)}`,
            date: "Aujourd'hui, " + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
            type: 'CREDIT',
            category: 'TOPUP',
            description: `Recharge Mobile Money (${selectedChannel})`,
            amount: selectedTopUpAmount,
          },
          ...prev,
        ]);
      }

      setNotification(`Recharge de ${formatCurrency(selectedTopUpAmount)} effectuée avec succès !`);
      setIsTopUpModalOpen(false);
      setTimeout(() => setNotification(null), 4000);
    });
  };

  // Calcul dynamique du pouvoir d'achat marketing
  const estimatedSmsCount = Math.max(0, Math.floor(balanceCents / 60));
  const estimatedAiCount = Math.max(0, Math.floor(balanceCents / 30));

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Notification Toast */}
        {notification && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-semibold text-emerald-800 shadow-sm animate-in fade-in">
            <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Portefeuille & Facturation</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gérez votre solde prépayé pour l'envoi de SMS et l'intelligence artificielle.
          </p>
        </div>

        {/* Section Supérieure : Cartes */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Carte 1 : Le Solde (Design FinTech) */}
          <div className="lg:col-span-2 relative bg-gradient-to-br from-gray-900 via-slate-900 to-gray-800 rounded-2xl p-8 text-white shadow-xl overflow-hidden">
            {/* Effet visuel */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
              <div>
                <p className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Wallet size={16} /> Solde Disponible
                </p>
                <h2 className="text-5xl font-black tracking-tighter">
                  {formatCurrency(balanceCents)}
                </h2>
                <p className="text-sm text-emerald-400 font-medium mt-2 flex items-center gap-1.5">
                  <Zap size={14} /> Suffisant pour ~{estimatedSmsCount} SMS ou {estimatedAiCount} requêtes IA
                </p>
              </div>

              <button
                onClick={() => setIsTopUpModalOpen(true)}
                className="px-6 py-3 bg-white text-gray-900 font-black rounded-xl hover:bg-gray-100 transition-colors shadow-lg flex items-center gap-2 flex-shrink-0"
              >
                <ArrowUpRight size={18} /> Recharger
              </button>
            </div>
          </div>

          {/* Carte 2 : Paramètres d'Auto-Recharge */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Settings size={20} />
                </div>
                {/* Toggle Switch */}
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={autoRecharge}
                    onChange={handleToggleAutoRecharge}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              <h3 className="text-base font-bold text-gray-900">Auto-Recharge</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Recharge automatiquement {formatCurrency(rechargeAmount)} via Mobile Money ou Carte lorsque le solde passe sous {formatCurrency(rechargeThreshold)}.
              </p>
            </div>
          </div>
        </div>

        {/* Section Inférieure : Le Grand Livre (Ledger) */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 flex justify-between items-center bg-gray-50/50">
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <History size={18} className="text-gray-400" /> Historique de Consommation
            </h3>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Grand Livre Immuable
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100">
                  <th className="px-6 py-4 font-bold">Transaction</th>
                  <th className="px-6 py-4 font-bold">Catégorie</th>
                  <th className="px-6 py-4 font-bold">Date</th>
                  <th className="px-6 py-4 font-bold text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {ledgerHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-gray-900 text-sm">{entry.description}</p>
                      <p className="text-xs text-gray-400 font-medium font-mono mt-0.5">{entry.id}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-md border ${
                          entry.category === 'TOPUP'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : entry.category === 'AI_TEXT' || entry.category === 'AI_IMAGE'
                              ? 'bg-purple-50 text-purple-700 border-purple-100'
                              : 'bg-blue-50 text-blue-700 border-blue-100'
                        }`}
                      >
                        {getCategoryIcon(entry.category)}
                        {entry.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 font-medium">
                      {entry.date}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span
                        className={`text-sm font-black ${
                          entry.type === 'CREDIT' ? 'text-emerald-600' : 'text-gray-900'
                        }`}
                      >
                        {entry.type === 'CREDIT' ? '+' : ''}
                        {entry.amount} XOF
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modale de Recharge Instantanée */}
      {isTopUpModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-xl font-black text-gray-900 mb-4">Recharger le Portefeuille</h3>

            {/* Paliers prédéfinis */}
            <div className="mb-5">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">
                Montant de recharge
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[5000, 10000, 25000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedTopUpAmount(amt)}
                    className={`py-2 text-xs font-black rounded-xl border transition-all ${
                      selectedTopUpAmount === amt
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    {formatCurrency(amt)}
                  </button>
                ))}
              </div>
            </div>

            {/* Sélecteur de méthode de paiement */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setSelectedChannel('WAVE')}
                className={`w-full flex items-center gap-4 p-4 border rounded-xl transition-all ${
                  selectedChannel === 'WAVE'
                    ? 'border-cyan-500 bg-cyan-50/50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="w-10 h-10 bg-cyan-100 text-cyan-600 rounded-full flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <div className="text-left flex-1">
                  <p className="font-bold text-gray-900">Wave Mobile Money</p>
                  <p className="text-xs text-gray-500">Sans frais de transaction</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedChannel('ORANGE_MONEY')}
                className={`w-full flex items-center gap-4 p-4 border rounded-xl transition-all ${
                  selectedChannel === 'ORANGE_MONEY'
                    ? 'border-orange-500 bg-orange-50/50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <div className="text-left flex-1">
                  <p className="font-bold text-gray-900">Orange Money / MTN</p>
                  <p className="text-xs text-gray-500">Paiement instantané par QR / Push</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedChannel('STRIPE')}
                className={`w-full flex items-center gap-4 p-4 border rounded-xl transition-all ${
                  selectedChannel === 'STRIPE'
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                  <CreditCard size={20} />
                </div>
                <div className="text-left flex-1">
                  <p className="font-bold text-gray-900">Carte Bancaire</p>
                  <p className="text-xs text-gray-500">Visa, Mastercard sécurisé par Stripe</p>
                </div>
              </button>
            </div>

            {/* Numéro pour push Mobile Money */}
            {selectedChannel !== 'STRIPE' && (
              <div className="mt-4">
                <label className="text-xs font-bold text-gray-600 block mb-1">
                  Numéro de téléphone (+225...)
                </label>
                <input
                  type="tel"
                  placeholder="+225 07 00 00 00 00"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}

            {/* Actions de la modale */}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsTopUpModalOpen(false)}
                className="py-2.5 px-4 text-sm font-bold text-gray-500 hover:text-gray-900"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmTopUp}
                disabled={isPending}
                className="py-2.5 px-5 bg-gray-900 text-white text-sm font-black rounded-xl hover:bg-black transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isPending && <Loader2 size={16} className="animate-spin" />}
                Payer {formatCurrency(selectedTopUpAmount)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
