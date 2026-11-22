'use client';

import React, { useState } from 'react';
import { Plus, Repeat, Search, CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react';

export interface SubscriptionRecord {
  id: string;
  status: 'ACTIVE' | 'SCHEDULED' | 'PAST_DUE' | 'CANCELLED';
  startDate: string;
  nextBillingDate?: string | null;
  amount: number;
  currency: string;
  provider: string;
  couponCode?: string | null;
  contact?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    company?: string | null;
  } | null;
  product?: {
    id: string;
    title: string;
  } | null;
  price?: {
    id: string;
    name: string;
    billingPeriod?: string | null;
  } | null;
}

interface SubscriptionsViewProps {
  initialSubscriptions: SubscriptionRecord[];
  contacts: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
  }>;
  products: Array<{
    id: string;
    title: string;
    prices: Array<{
      id: string;
      name: string;
      amount: number;
      currency: string;
      pricingType: string;
    }>;
  }>;
  onRefresh: () => void;
}

export function SubscriptionsView({
  initialSubscriptions,
  contacts,
  products,
  onRefresh,
}: SubscriptionsViewProps) {
  const subscriptions = initialSubscriptions;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  // New Subscription Form
  const [contactId, setContactId] = useState(contacts[0]?.id || '');
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [priceId, setPriceId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === productId);

  const formatCurrency = (val: number, cur = 'XOF') => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: cur === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const list = Array.isArray(subscriptions) ? subscriptions : [];
  const filtered = list.filter((sub) => {
    if (statusFilter !== 'ALL' && sub.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const clientMatch =
        (sub.contact?.firstName || '').toLowerCase().includes(q) ||
        (sub.contact?.lastName || '').toLowerCase().includes(q) ||
        (sub.contact?.email || '').toLowerCase().includes(q);
      const prodMatch = (sub.product?.title || '').toLowerCase().includes(q);
      return clientMatch || prodMatch;
    }
    return true;
  });

  const handleToggleStatus = async (subId: string, currentStatus: string) => {
    const action = currentStatus === 'CANCELLED' ? 'RESUME' : 'CANCEL';
    try {
      const res = await fetch(`/api/syncrolum/payments/subscriptions/${subId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId || !productId || !priceId) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/syncrolum/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactId,
          productId,
          priceId,
          couponCode: couponCode || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de la création de l abonnement');
      }

      setModalOpen(false);
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur imprévue');
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            Actif
          </span>
        );
      case 'PAST_DUE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            En retard
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
            Résilié
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
            Planifié
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Abonnements Récurrents</h2>
          <p className="text-xs text-slate-500">
            Suivi des prélèvements automatisés (Mobile Money & Cartes)
          </p>
        </div>

        <button
          onClick={() => {
            if (selectedProduct?.prices[0]) {
              setPriceId(selectedProduct.prices[0].id);
            }
            setModalOpen(true);
          }}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouvel abonnement
        </button>
      </div>

      {/* Filtres */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher par client ou produit..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs px-3 py-1.5 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
        >
          <option value="ALL">Tous les abonnements</option>
          <option value="ACTIVE">Actif</option>
          <option value="PAST_DUE">En retard</option>
          <option value="CANCELLED">Résilié</option>
        </select>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px] bg-slate-50/50">
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Produit & Formule</th>
              <th className="py-3 px-4 text-right">Montant</th>
              <th className="py-3 px-4">Prochaine Échéance</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <Repeat className="w-10 h-10 mx-auto mb-2 opacity-40 text-teal-600" />
                  Aucun abonnement récurrent enregistré.
                </td>
              </tr>
            ) : (
              filtered.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {sub.contact
                      ? `${sub.contact.firstName || ''} ${sub.contact.lastName || ''}`.trim()
                      : 'Client'}
                    {sub.contact?.email && (
                      <p className="text-[11px] font-normal text-slate-500">{sub.contact.email}</p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-800">
                      {sub.product?.title || 'Produit'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {sub.price?.name || 'Formule mensuelle'}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">
                    {formatCurrency(sub.amount, sub.currency)}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {sub.nextBillingDate
                      ? new Date(sub.nextBillingDate).toLocaleDateString('fr-FR')
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-center">{getStatusBadge(sub.status)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleToggleStatus(sub.id, sub.status)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                        sub.status === 'CANCELLED'
                          ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {sub.status === 'CANCELLED' ? 'Réactiver' : 'Résilier'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Nouvel Abonnement */}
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
              <h3 className="font-bold text-sm text-slate-900">Planifier un abonnement client</h3>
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

            <form onSubmit={handleCreateSubscription} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Client bénéficiaire *
                </label>
                <select
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName || ''} {c.lastName || ''} — {c.email || ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Produit du catalogue *
                </label>
                <select
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    const p = products.find((prod) => prod.id === e.target.value);
                    if (p?.prices[0]) setPriceId(p.prices[0].id);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              {selectedProduct && selectedProduct.prices.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Formule / Tarif *
                  </label>
                  <select
                    value={priceId}
                    onChange={(e) => setPriceId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    {selectedProduct.prices.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name} ({formatCurrency(pr.amount, pr.currency)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Code promo / Réduction (optionnel)
                </label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Ex : VIP2026"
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
                  Activer l&apos;abonnement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
