'use client';

import React, { useState } from 'react';
import {
  Plus,
  Link as LinkIcon,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  AlertCircle,
  X,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

export interface PaymentLinkRecord {
  id: string;
  title: string;
  slug: string;
  amount?: number | null;
  currency: string;
  active: boolean;
  product?: { id: string; title: string } | null;
  price?: { id: string; name: string; amount: number; currency: string } | null;
  createdAt: string;
}

interface PaymentLinksViewProps {
  initialLinks: PaymentLinkRecord[];
  products: Array<{
    id: string;
    title: string;
    prices: Array<{ id: string; name: string; amount: number; currency: string }>;
  }>;
  onRefresh: () => void;
}

export function PaymentLinksView({
  initialLinks = [],
  products = [],
  onRefresh,
}: PaymentLinksViewProps) {
  const [links, setLinks] = useState<PaymentLinkRecord[]>(
    Array.isArray(initialLinks) ? initialLinks : [],
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Link form
  const [title, setTitle] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customAmount, setCustomAmount] = useState<number | ''>('');
  const [currency, setCurrency] = useState('XOF');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatCurrency = (val: number, cur = 'XOF') => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: cur === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const handleCopy = async (slug: string, id: string) => {
    const url = `${window.location.origin}/pay/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    try {
      const res = await fetch(`/api/syncrolum/payments/payment-links/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !current }),
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce lien de paiement ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/payments/payment-links/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setLinks((prev) => (Array.isArray(prev) ? prev.filter((l) => l.id !== id) : []));
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Le titre du lien est obligatoire');
      return;
    }
    setSaving(true);
    setError(null);

    const prod = products.find((p) => p.id === selectedProductId);
    const price = prod?.prices[0];

    try {
      const res = await fetch('/api/syncrolum/payments/payment-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          productId: selectedProductId || null,
          priceId: price?.id || null,
          amount: customAmount ? Number(customAmount) : price?.amount || 0,
          currency,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de la création');
      }

      setModalOpen(false);
      setTitle('');
      setSelectedProductId('');
      setCustomAmount('');
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Liens de Paiement Rapides</h2>
          <p className="text-xs text-slate-500">
            Partagez un lien direct sur WhatsApp, réseaux sociaux ou SMS pour encaisser
            immédiatement
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Créer un lien de paiement
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px] bg-slate-50/50">
              <th className="py-3 px-4">Titre du lien</th>
              <th className="py-3 px-4">Produit lié</th>
              <th className="py-3 px-4 text-right">Montant</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-right">Lien & Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {links.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  <LinkIcon className="w-10 h-10 mx-auto mb-2 opacity-40 text-teal-600" />
                  Aucun lien de paiement actif. Créez votre premier lien en 1 clic !
                </td>
              </tr>
            ) : (
              links.map((link) => {
                const amount = link.price?.amount ?? link.amount ?? 0;
                const cur = link.price?.currency ?? link.currency;

                return (
                  <tr key={link.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {link.title}
                      <p className="text-[11px] font-mono text-teal-700 font-normal">
                        /pay/{link.slug}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {link.product?.title || 'Tarif libre'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(amount, cur)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleActive(link.id, link.active)}
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                          link.active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {link.active ? 'Actif' : 'Inactif'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleCopy(link.slug, link.id)}
                          title="Copier l'URL publique"
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                        >
                          {copiedId === link.id ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        <a
                          href={`/pay/${link.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Tester le lien"
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        <button
                          onClick={() => handleDelete(link.id)}
                          title="Supprimer"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Création Lien */}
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
              <h3 className="font-bold text-sm text-slate-900">Nouveau Lien de Paiement Rapide</h3>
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

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Titre de la page / offre *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex : Inscription Séminaire Leadership"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Associer un produit du catalogue (Optionnel)
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="">Montant libre / Produit personnalisé</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              {!selectedProductId && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Montant</label>
                    <input
                      type="number"
                      min="100"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(Number(e.target.value) || '')}
                      placeholder="Ex : 25000"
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
              )}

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
                  Générer le lien
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
