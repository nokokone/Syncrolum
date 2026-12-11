'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Building2,
  Plus,
  Search,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react';

export interface TransactionRecord {
  id: string;
  orderNumber?: string | undefined;
  amount: number;
  currency: string;
  status: string;
  provider: string;
  method?: string | null | undefined;
  customerName?: string | null | undefined;
  customerEmail?: string | null | undefined;
  customerPhone?: string | null | undefined;
  createdAt: string;
  invoice?:
    | { id: string; invoiceNumber: string; title?: string | null | undefined }
    | null
    | undefined;
}

interface TransactionsViewProps {
  initialTransactions: TransactionRecord[];
  contacts: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    currency: string;
    status: string;
  }>;
  onRefresh: () => void;
}

export function TransactionsView({
  initialTransactions,
  contacts,
  invoices,
  onRefresh,
}: TransactionsViewProps) {
  const transactions = initialTransactions;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  // Manual payment form
  const [invoiceId, setInvoiceId] = useState('');
  const [contactId, setContactId] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [currency, setCurrency] = useState('XOF');
  const [method, setMethod] = useState<
    'CASH' | 'BANK_TRANSFER' | 'WAVE_DIRECT' | 'ORANGE_MONEY_DIRECT' | 'OTHER'
  >('CASH');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatCurrency = (val: number, cur = 'XOF') => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: cur === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const list = Array.isArray(transactions) ? transactions : [];
  const filtered = list.filter((tx) => {
    if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
    if (providerFilter !== 'ALL' && tx.provider !== providerFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const numMatch = (tx.orderNumber || tx.id).toLowerCase().includes(q);
      const nameMatch = (tx.customerName || '').toLowerCase().includes(q);
      const emailMatch = (tx.customerEmail || '').toLowerCase().includes(q);
      return numMatch || nameMatch || emailMatch;
    }
    return true;
  });

  const handleRecordManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setError('Veuillez saisir un montant valide');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/syncrolum/payments/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: invoiceId || null,
          contactId: contactId || null,
          amount: Number(amount),
          currency,
          method,
          reference: reference || null,
          notes: notes || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de l enregistrement');
      }

      setModalOpen(false);
      setInvoiceId('');
      setAmount('');
      setReference('');
      setNotes('');
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const getMethodIcon = (m?: string | null, prov = 'BICTORYS') => {
    if (m === 'WAVE' || m === 'ORANGE_MONEY' || m === 'MTN_MOMO' || m === 'FREE_MONEY') {
      return <Smartphone className="w-4 h-4 text-teal-600" />;
    }
    if (m === 'CARD' || prov === 'STRIPE') {
      return <CreditCard className="w-4 h-4 text-slate-600" />;
    }
    return <Building2 className="w-4 h-4 text-slate-500" />;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Journal des Transactions & Encaissages
          </h2>
          <p className="text-xs text-slate-500">
            Historique omnicanal (Mobile Money, Cartes Bancaires, Virements & Espèces)
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Enregistrer un paiement manuel
        </button>
      </div>

      {/* Filtres */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher par ID, client, référence..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
          >
            <option value="ALL">Toutes les passerelles</option>
            <option value="BICTORYS">Bictorys (Mobile Money)</option>
            <option value="SASPAY">SasPay</option>
            <option value="STRIPE">Stripe</option>
            <option value="PAYPAL">PayPal</option>
            <option value="MANUAL">Paiement Manuel</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="SUCCEEDED">Succès</option>
            <option value="PENDING">En attente</option>
            <option value="FAILED">Échoué</option>
          </select>
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px] bg-slate-50/50">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Moyen de paiement</th>
              <th className="py-3 px-4 text-right">Montant</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-right">Facture / Réf</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-40 text-teal-600" />
                  Aucune transaction enregistrée.
                </td>
              </tr>
            ) : (
              filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(tx.createdAt).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {tx.customerName || 'Client'}
                    {tx.customerPhone && (
                      <p className="text-[11px] text-slate-500 font-normal">{tx.customerPhone}</p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {getMethodIcon(tx.method, tx.provider)}
                      <span className="font-medium text-slate-700">{tx.method || tx.provider}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">
                    {formatCurrency(tx.amount, tx.currency)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        tx.status === 'SUCCEEDED' || tx.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tx.status === 'FAILED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tx.status === 'SUCCEEDED' || tx.status === 'PAID' ? 'Succès' : tx.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[11px] text-teal-700">
                    {tx.invoice?.invoiceNumber || tx.orderNumber || tx.id.slice(-8)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Paiement Manuel */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 max-w-md w-full text-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Enregistrer un règlement reçu</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRecordManualPayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Lier à une facture (Optionnel)
                </label>
                <select
                  value={invoiceId}
                  onChange={(e) => {
                    setInvoiceId(e.target.value);
                    const inv = invoices.find((i) => i.id === e.target.value);
                    if (inv) {
                      setAmount(inv.totalAmount);
                      setCurrency(inv.currency);
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="">Aucune facture liée</option>
                  {invoices
                    .filter((i) => i.status !== 'PAID')
                    .map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} — {formatCurrency(inv.totalAmount, inv.currency)}
                      </option>
                    ))}
                </select>
              </div>

              {!invoiceId && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact client</label>
                  <select
                    value={contactId}
                    onChange={(e) => setContactId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="">Sélectionner un contact...</option>
                    {contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName || ''} {c.lastName || ''} — {c.email || ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Montant encaissé *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value) || '')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Devise</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="XOF">XOF (FCFA)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Canal de réception
                </label>
                <select
                  value={method}
                  onChange={(e) =>
                    setMethod(
                      e.target.value as
                        | 'CASH'
                        | 'BANK_TRANSFER'
                        | 'WAVE_DIRECT'
                        | 'ORANGE_MONEY_DIRECT'
                        | 'OTHER',
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="CASH">Espèces / Cash à la livraison</option>
                  <option value="BANK_TRANSFER">Virement bancaire direct</option>
                  <option value="WAVE_DIRECT">Wave direct (Hors API)</option>
                  <option value="ORANGE_MONEY_DIRECT">Orange Money direct</option>
                  <option value="OTHER">Autre</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Référence du reçu ou bordereau
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex : VIR-2026-SGBS-001"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Valider l&apos;encaissement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
