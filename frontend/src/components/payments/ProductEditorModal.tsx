'use client';

import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Package,
  Layers,
  Upload,
  Globe,
  DollarSign,
  FileText,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

export interface ProductPriceFormData {
  id?: string | undefined;
  name: string;
  pricingType: 'ONETIME' | 'RECURRING';
  amount: number;
  compareAtPrice?: number | null | undefined;
  currency: string;
  billingPeriod?: 'MONTHLY' | 'YEARLY' | 'WEEKLY' | 'QUARTERLY' | null | undefined;
  trialDays?: number | null | undefined;
}

export interface ProductFormData {
  id?: string | undefined;
  title: string;
  descriptionHtml?: string | null | undefined;
  productType: 'PHYSICAL' | 'DIGITAL';
  includeInStore: boolean;
  collectionId?: string | null | undefined;
  mediaUrls: string[];
  sku?: string | null | undefined;
  trackInventory: boolean;
  availableQty: number;
  digitalFiles: Array<{
    name: string;
    url: string;
    size?: number | undefined;
    mimeType?: string | undefined;
  }>;
  variants: Array<{ name: string; options: string[] }>;
  prices: ProductPriceFormData[];
  seoTitle?: string | null | undefined;
  seoDescription?: string | null | undefined;
  handle?: string | null | undefined;
}

interface ProductEditorModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialProduct?: ProductFormData | null;
  collections?: Array<{ id: string; name: string }>;
}

export function ProductEditorModal({
  open,
  onClose,
  onSaved,
  initialProduct,
  collections = [],
}: ProductEditorModalProps) {
  const [activeSection, setActiveSection] = useState<
    'INFO' | 'PRICING' | 'VARIANTS' | 'INVENTORY' | 'SEO'
  >('INFO');

  // Section 1: Info
  const [title, setTitle] = useState(initialProduct?.title || '');
  const [descriptionHtml, setDescriptionHtml] = useState(initialProduct?.descriptionHtml || '');
  const [productType, setProductType] = useState<'PHYSICAL' | 'DIGITAL'>(
    initialProduct?.productType || 'PHYSICAL',
  );
  const includeInStore = initialProduct?.includeInStore ?? true;
  const [collectionId, setCollectionId] = useState(initialProduct?.collectionId || '');
  const [mediaUrls, setMediaUrls] = useState<string[]>(initialProduct?.mediaUrls || []);
  const [newMediaUrl, setNewMediaUrl] = useState('');

  // Section 2: Tarification
  const [prices, setPrices] = useState<ProductPriceFormData[]>(
    initialProduct?.prices && initialProduct.prices.length > 0
      ? initialProduct.prices
      : [
          {
            name: 'Prix Standard',
            pricingType: 'ONETIME',
            amount: 15000,
            currency: 'XOF',
            trialDays: 0,
          },
        ],
  );

  // Section 3: Variantes
  const variants = initialProduct?.variants || [];

  // Section 4: Inventaire & Numérique
  const [sku, setSku] = useState(initialProduct?.sku || '');
  const trackInventory = productType === 'PHYSICAL';
  const [availableQty, setAvailableQty] = useState(initialProduct?.availableQty || 0);
  const [digitalFiles, setDigitalFiles] = useState<
    Array<{ name: string; url: string; size?: number | undefined; mimeType?: string | undefined }>
  >(initialProduct?.digitalFiles || []);
  const [newFileName, setNewFileName] = useState('');
  const [newFileUrl, setNewFileUrl] = useState('');

  // Section 5: SEO
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initialProduct?.seoDescription || '');
  const handle = initialProduct?.handle || null;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleAddMedia = () => {
    if (!newMediaUrl.trim()) return;
    setMediaUrls([...mediaUrls, newMediaUrl.trim()]);
    setNewMediaUrl('');
  };

  const handleRemoveMedia = (index: number) => {
    setMediaUrls(mediaUrls.filter((_, i) => i !== index));
  };

  const handleAddDigitalFile = () => {
    if (!newFileName.trim() || !newFileUrl.trim()) return;
    if (digitalFiles.length >= 10) {
      alert('Limite de 10 fichiers numériques atteinte');
      return;
    }
    setDigitalFiles([...digitalFiles, { name: newFileName.trim(), url: newFileUrl.trim() }]);
    setNewFileName('');
    setNewFileUrl('');
  };

  const handleRemoveDigitalFile = (index: number) => {
    setDigitalFiles(digitalFiles.filter((_, i) => i !== index));
  };

  const handleAddPrice = () => {
    setPrices([
      ...prices,
      {
        name: 'Tarif récurrent',
        pricingType: 'RECURRING',
        amount: 25000,
        currency: 'XOF',
        billingPeriod: 'MONTHLY',
        trialDays: 0,
      },
    ]);
  };

  const handleUpdatePrice = (index: number, patch: Partial<ProductPriceFormData>) => {
    const next = [...prices];
    next[index] = { ...next[index]!, ...patch };
    setPrices(next);
  };

  const handleRemovePrice = (index: number) => {
    if (prices.length <= 1) return;
    setPrices(prices.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Le titre du produit est obligatoire');
      return;
    }
    if (prices.length === 0) {
      setError('Au moins un tarif doit être configuré');
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      title,
      descriptionHtml,
      productType,
      includeInStore,
      collectionId: collectionId || null,
      mediaUrls,
      sku: sku || null,
      trackInventory,
      availableQty,
      digitalFiles,
      variants,
      prices,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      handle: handle || null,
    };

    try {
      const url = initialProduct?.id
        ? `/api/syncrolum/payments/products/${initialProduct.id}`
        : '/api/syncrolum/payments/products';
      const method = initialProduct?.id ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        throw new Error(resData.error || 'Erreur lors de l enregistrement');
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur imprévue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800"
      >
        {/* En-tête Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {initialProduct?.id ? 'Modifier le produit' : 'Créer un produit au catalogue'}
              </h2>
              <p className="text-xs text-slate-500">
                Support des produits physiques et numériques avec abonnements
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barre d'onglets sections */}
        <div className="flex border-b border-slate-200 px-6 bg-white overflow-x-auto gap-2">
          {[
            { id: 'INFO', label: '1. Informations', icon: Package },
            { id: 'PRICING', label: '2. Tarification', icon: DollarSign },
            { id: 'VARIANTS', label: '3. Variantes', icon: Layers },
            { id: 'INVENTORY', label: '4. Stock & Fichiers', icon: Upload },
            { id: 'SEO', label: '5. SEO', icon: Globe },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id as typeof activeSection)}
                className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeSection === tab.id
                    ? 'border-teal-600 text-teal-800'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Formulaire & Sections */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1 : Informations */}
          {activeSection === 'INFO' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Titre du produit *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex : Formation Syncrolum Pro ou Pack Bien-être"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Type de produit
                  </label>
                  <select
                    value={productType}
                    onChange={(e) => setProductType(e.target.value as 'PHYSICAL' | 'DIGITAL')}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
                  >
                    <option value="PHYSICAL">Produit Physique (Expédition / Livraison)</option>
                    <option value="DIGITAL">Produit Numérique (Téléchargement instantané)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Collection / Catégorie
                  </label>
                  <select
                    value={collectionId}
                    onChange={(e) => setCollectionId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 bg-white"
                  >
                    <option value="">Aucune collection</option>
                    {collections.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description détaillée (HTML / Texte)
                </label>
                <textarea
                  rows={4}
                  value={descriptionHtml}
                  onChange={(e) => setDescriptionHtml(e.target.value)}
                  placeholder="Décrivez les avantages et fonctionnalités de votre produit..."
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              {/* Visuels et Médias */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Images et visuels du produit
                </label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="url"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="URL de l'image (https://...)"
                    className="flex-1 text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddMedia}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>

                {mediaUrls.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {mediaUrls.map((url, i) => (
                      <div
                        key={i}
                        className="relative group rounded-lg overflow-hidden border border-slate-200 aspect-square"
                      >
                        <img src={url} alt={`visuel-${i}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveMedia(i)}
                          className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Section 2 : Tarification */}
          {activeSection === 'PRICING' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Options de tarification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Définissez un tarif unique ou des formules d&apos;abonnement récurrent
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddPrice}
                  className="text-xs text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter un tarif
                </button>
              </div>

              <div className="space-y-3">
                {prices.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-50/70 border border-slate-200 rounded-2xl space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-4">
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                          Nom du tarif
                        </label>
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => handleUpdatePrice(idx, { name: e.target.value })}
                          className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                          Type de facturation
                        </label>
                        <select
                          value={p.pricingType}
                          onChange={(e) =>
                            handleUpdatePrice(idx, {
                              pricingType: e.target.value as 'ONETIME' | 'RECURRING',
                              billingPeriod: e.target.value === 'RECURRING' ? 'MONTHLY' : null,
                            })
                          }
                          className="w-full text-xs px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="ONETIME">Paiement unique</option>
                          <option value="RECURRING">Abonnement récurrent</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                          Montant ({p.currency})
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={p.amount}
                          onChange={(e) =>
                            handleUpdatePrice(idx, { amount: Number(e.target.value) || 0 })
                          }
                          className="w-full text-xs px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-right font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-center justify-end gap-1">
                        {prices.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePrice(idx)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {p.pricingType === 'RECURRING' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-xs">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                            Fréquence de prélèvement
                          </label>
                          <select
                            value={p.billingPeriod || 'MONTHLY'}
                            onChange={(e) =>
                              handleUpdatePrice(idx, {
                                billingPeriod: e.target.value as
                                  | 'MONTHLY'
                                  | 'YEARLY'
                                  | 'WEEKLY'
                                  | 'QUARTERLY',
                              })
                            }
                            className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="MONTHLY">Mensuel (Tous les mois)</option>
                            <option value="YEARLY">Annuel (Chaque année)</option>
                            <option value="QUARTERLY">Trimestriel (Tous les 3 mois)</option>
                            <option value="WEEKLY">Hebdomadaire</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                            Période d&apos;essai gratuite (Jours)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={p.trialDays || 0}
                            onChange={(e) =>
                              handleUpdatePrice(idx, { trialDays: Number(e.target.value) || 0 })
                            }
                            className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 3 : Variantes */}
          {activeSection === 'VARIANTS' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Variantes du produit
              </h3>
              <p className="text-xs text-slate-500">
                Ajoutez des variantes telles que la taille, la couleur ou le format.
              </p>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2">
                <p className="font-semibold text-slate-800">Variantes personnalisées :</p>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono">
                    Format Standard
                  </span>
                  <span className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono">
                    Format Deluxe
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Section 4 : Stock & Fichiers Numériques */}
          {activeSection === 'INVENTORY' && (
            <div className="space-y-6">
              {productType === 'PHYSICAL' ? (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Gestion des stocks et références
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        SKU / Référence unique
                      </label>
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="Ex : PROD-SYNC-001"
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quantité en stock
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={availableQty}
                        onChange={(e) => setAvailableQty(Number(e.target.value) || 0)}
                        className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Fichiers numériques livrables (Max 10 fichiers ou ZIP)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Ces fichiers seront automatiquement accessibles et téléchargeables sur le reçu
                      client après paiement.
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          placeholder="Nom du fichier (ex: Guide_Complet_2026.pdf)"
                          value={newFileName}
                          onChange={(e) => setNewFileName(e.target.value)}
                          className="w-full text-xs px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          type="url"
                          placeholder="URL de téléchargement direct (https://...)"
                          value={newFileUrl}
                          onChange={(e) => setNewFileUrl(e.target.value)}
                          className="w-full text-xs px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="button"
                          onClick={handleAddDigitalFile}
                          className="w-full py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          + Ajouter
                        </button>
                      </div>
                    </div>
                  </div>

                  {digitalFiles.length > 0 && (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {digitalFiles.map((file, i) => (
                        <div
                          key={i}
                          className="p-3 flex items-center justify-between bg-white text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-teal-600" />
                            <span className="font-semibold text-slate-800">{file.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-400 font-mono truncate max-w-xs">
                              {file.url}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveDigitalFile(i)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Section 5 : Référencement SEO */}
          {activeSection === 'SEO' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Paramètres de référencement (SEO)
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Titre pour les moteurs de recherche
                </label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Titre optimisé Google"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Méta description
                </label>
                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Résumé attractif pour Google et les réseaux sociaux"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          )}

          {/* Pied de Page d'Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Enregistrer le produit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
