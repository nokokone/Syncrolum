'use client';

import React, { useState } from 'react';
import { Plus, Search, Package, Copy, Trash2, Edit, Upload, AlertCircle, X } from 'lucide-react';
import { ProductEditorModal, type ProductFormData } from './ProductEditorModal';

export interface CatalogProductRecord {
  id: string;
  title: string;
  descriptionHtml?: string | null;
  productType: 'PHYSICAL' | 'DIGITAL';
  includeInStore: boolean;
  collectionId?: string | null;
  collection?: { id: string; name: string } | null;
  mediaUrls?: unknown;
  sku?: string | null;
  trackInventory: boolean;
  availableQty?: number | null;
  digitalFilesJson?: unknown;
  variantsJson?: unknown;
  prices: Array<{
    id: string;
    name: string;
    pricingType: 'ONETIME' | 'RECURRING';
    amount: number;
    compareAtPrice?: number | null;
    currency: string;
    billingPeriod?: 'MONTHLY' | 'YEARLY' | 'WEEKLY' | 'QUARTERLY' | null;
    trialDays?: number | null;
  }>;
  createdAt: string;
}

interface ProductsViewProps {
  initialProducts: CatalogProductRecord[];
  collections?: Array<{ id: string; name: string }>;
  onRefresh: () => void;
}

export function ProductsView({ initialProducts, collections = [], onRefresh }: ProductsViewProps) {
  const [products, setProducts] = useState<CatalogProductRecord[]>(initialProducts);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'PHYSICAL' | 'DIGITAL'>('ALL');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductFormData | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);

  const formatCurrency = (val: number, cur = 'XOF') => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: cur,
      maximumFractionDigits: cur === 'XOF' ? 0 : 2,
    }).format(val);
  };

  const list = Array.isArray(products) ? products : [];
  const filtered = list.filter((p) => {
    if (typeFilter !== 'ALL' && p.productType !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchSku = (p.sku || '').toLowerCase().includes(q);
      return matchTitle || matchSku;
    }
    return true;
  });

  const handleDuplicate = async (productId: string) => {
    try {
      const res = await fetch(`/api/syncrolum/payments/products/${productId}/duplicate`, {
        method: 'POST',
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!confirm('Supprimer ce produit du catalogue ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/payments/products/${productId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setProducts((prev) => (Array.isArray(prev) ? prev.filter((p) => p.id !== productId) : []));
        onRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleImportCsv = async () => {
    if (!csvText.trim()) return;
    setImportingCsv(true);
    setCsvError(null);

    try {
      // Simple parse lines: title, amount, currency, productType
      const lines = csvText.trim().split('\n');
      const items = [];
      for (const line of lines) {
        const parts = line.split(',').map((s) => s.trim());
        if (parts.length >= 2) {
          items.push({
            title: parts[0] || 'Produit importé',
            amount: parseFloat(parts[1] || '0') || 0,
            currency: parts[2] || 'XOF',
            productType: parts[3] === 'DIGITAL' ? 'DIGITAL' : 'PHYSICAL',
          });
        }
      }

      if (items.length === 0) {
        throw new Error('Aucune ligne valide trouvée dans le CSV');
      }

      const res = await fetch('/api/syncrolum/payments/products/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de l import');
      }

      setCsvModalOpen(false);
      setCsvText('');
      onRefresh();
    } catch (err: unknown) {
      setCsvError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setImportingCsv(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      {/* Barre d'action supérieure */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Catalogue des Produits & Offres</h2>
          <p className="text-xs text-slate-500">
            Gérez vos produits physiques, abonnements et fichiers numériques livrables
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCsvModalOpen(true)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Importer CSV
          </button>
          <button
            onClick={() => {
              setEditingProduct(null);
              setEditorOpen(true);
            }}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nouveau produit
          </button>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher par titre ou SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
              typeFilter === 'ALL'
                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                : 'text-slate-600'
            }`}
          >
            Tous ({products.length})
          </button>
          <button
            onClick={() => setTypeFilter('PHYSICAL')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
              typeFilter === 'PHYSICAL'
                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                : 'text-slate-600'
            }`}
          >
            Physiques
          </button>
          <button
            onClick={() => setTypeFilter('DIGITAL')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
              typeFilter === 'DIGITAL'
                ? 'bg-teal-50 text-teal-800 border border-teal-200'
                : 'text-slate-600'
            }`}
          >
            Numériques
          </button>
        </div>
      </div>

      {/* Tableau des Produits */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px] bg-slate-50/50">
              <th className="py-3 px-4">Produit</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Tarification</th>
              <th className="py-3 px-4">Stock / Fichiers</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  <Package className="w-10 h-10 mx-auto mb-2 opacity-40 text-teal-600" />
                  Aucun produit dans votre catalogue. Créez votre première offre !
                </td>
              </tr>
            ) : (
              filtered.map((prod) => {
                const media = (prod.mediaUrls as string[]) || [];
                const digitalCount = Array.isArray(prod.digitalFilesJson)
                  ? prod.digitalFilesJson.length
                  : 0;
                const primaryPrice = prod.prices[0];

                return (
                  <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {media[0] ? (
                            <img
                              src={media[0]}
                              alt={prod.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{prod.title}</p>
                          {prod.sku && (
                            <p className="text-[11px] text-slate-500 font-mono">SKU: {prod.sku}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          prod.productType === 'DIGITAL'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {prod.productType === 'DIGITAL' ? 'Numérique' : 'Physique'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {primaryPrice ? (
                        <div>
                          <p className="font-bold text-slate-900">
                            {formatCurrency(primaryPrice.amount, primaryPrice.currency)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {primaryPrice.pricingType === 'RECURRING'
                              ? `Abonnement ${primaryPrice.billingPeriod?.toLowerCase() || 'mensuel'}`
                              : 'Paiement unique'}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Gratuit</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {prod.productType === 'DIGITAL' ? (
                        <span className="text-slate-600 font-medium">
                          {digitalCount} fichier(s) téléchargeable(s)
                        </span>
                      ) : prod.trackInventory ? (
                        <span
                          className={`font-medium ${
                            (prod.availableQty || 0) > 0 ? 'text-slate-700' : 'text-rose-600'
                          }`}
                        >
                          {prod.availableQty || 0} en stock
                        </span>
                      ) : (
                        <span className="text-slate-400">Non suivi</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Dupliquer */}
                        <button
                          onClick={() => handleDuplicate(prod.id)}
                          title="Dupliquer le produit"
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Modifier */}
                        <button
                          onClick={() => {
                            setEditingProduct({
                              id: prod.id,
                              title: prod.title,
                              descriptionHtml: prod.descriptionHtml,
                              productType: prod.productType,
                              includeInStore: prod.includeInStore,
                              collectionId: prod.collectionId,
                              mediaUrls: (prod.mediaUrls as string[]) || [],
                              sku: prod.sku,
                              trackInventory: prod.trackInventory,
                              availableQty: prod.availableQty || 0,
                              digitalFiles:
                                (prod.digitalFilesJson as ProductFormData['digitalFiles']) || [],
                              variants: (prod.variantsJson as ProductFormData['variants']) || [],
                              prices: prod.prices.map((p) => ({
                                id: p.id,
                                name: p.name,
                                pricingType: p.pricingType,
                                amount: p.amount,
                                compareAtPrice: p.compareAtPrice,
                                currency: p.currency,
                                billingPeriod: p.billingPeriod,
                                trialDays: p.trialDays || 0,
                              })),
                            });
                            setEditorOpen(true);
                          }}
                          title="Modifier"
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Supprimer */}
                        <button
                          onClick={() => handleDelete(prod.id)}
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

      {/* Modal Éditeur Produit */}
      {editorOpen && (
        <ProductEditorModal
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          onSaved={() => {
            onRefresh();
          }}
          initialProduct={editingProduct}
          collections={collections}
        />
      )}

      {/* Modal Import CSV */}
      {csvModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={() => setCsvModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 max-w-lg w-full text-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Importer des produits (CSV)</h3>
              <button
                onClick={() => setCsvModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Collez vos lignes CSV au format :{' '}
              <code>Titre, Prix, Devise, Type(PHYSICAL/DIGITAL)</code>
            </p>

            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Ex:&#10;Guide Formation, 15000, XOF, DIGITAL&#10;T-shirt Syncrolum, 10000, XOF, PHYSICAL"
              className="w-full text-xs font-mono p-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />

            {csvError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{csvError}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={importingCsv}
                onClick={handleImportCsv}
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                {importingCsv ? 'Importation...' : 'Lancer l import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
