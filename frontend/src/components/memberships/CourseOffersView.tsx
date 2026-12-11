'use client';

import { useState, useEffect } from 'react';
import {
  Tag,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Trash2,
  CreditCard,
  Sparkles,
  Loader2,
  ArrowLeft,
  Smartphone,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface CourseOfferItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  pricingType: 'FREE' | 'ONE_TIME' | 'RECURRING';
  price: number;
  currency: string;
  customPriceDisplay: string | null;
  isTestMode: boolean;
  published: boolean;
  checkoutPosterUrl: string | null;
  checkoutLogoUrl: string | null;
  requirePhone: boolean;
  requireAddress: boolean;
  termsType: 'NONE' | 'REQUIRED' | 'CUSTOM';
  customTermsText: string | null;
  products?: Array<{
    course: { id: string; title: string; slug: string; thumbnailUrl: string | null };
  }>;
  upsells?: Array<{
    id: string;
    title: string;
    price: number;
    currency: string;
    targetProductTitle?: string | null;
  }>;
}

interface CourseOffersViewProps {
  initialOffers: CourseOfferItem[];
  availableCourses: Array<{ id: string; title: string }>;
  portalSlug: string;
}

export function CourseOffersView({
  initialOffers,
  availableCourses,
  portalSlug,
}: CourseOffersViewProps) {
  const [offers, setOffers] = useState<CourseOfferItem[]>(initialOffers);
  const [search, setSearch] = useState('');
  const [selectedOffer, setSelectedOffer] = useState<CourseOfferItem | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Modale création d'offre
  const [createModal, setCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createPrice, setCreatePrice] = useState<number>(0);
  const [createCurrency, setCreateCurrency] = useState('XOF');
  const [createType, setCreateType] = useState<'FREE' | 'ONE_TIME' | 'RECURRING'>('FREE');
  const [createProductIds, setCreateProductIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // Sauvegarde modification checkout
  const [savingOffer, setSavingOffer] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Modale ajout Upsell
  const [upsellModal, setUpsellModal] = useState(false);
  const [upsellTitle, setUpsellTitle] = useState('');
  const [upsellPrice, setUpsellPrice] = useState<number>(5000);
  const [addingUpsell, setAddingUpsell] = useState(false);

  const [origin, setOrigin] = useState('');
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  async function reloadOffers() {
    try {
      const res = await api<{ offers: CourseOfferItem[] }>('/api/syncrolum/memberships/offers');
      setOffers(res.offers || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!createTitle.trim()) return;
    setCreating(true);
    try {
      const res = await api<{ success: boolean; offer: CourseOfferItem }>(
        '/api/syncrolum/memberships/offers',
        {
          method: 'POST',
          body: JSON.stringify({
            title: createTitle.trim(),
            pricingType: createType,
            price: createType === 'FREE' ? 0 : createPrice,
            currency: createCurrency,
            productIds: createProductIds,
          }),
        },
      );
      if (res.offer) {
        await reloadOffers();
        setCreateModal(false);
        setCreateTitle('');
        setCreatePrice(0);
        setSelectedOffer(res.offer);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveOfferCheckout() {
    if (!selectedOffer) return;
    setSavingOffer(true);
    setSaveSuccess(false);
    try {
      const res = await api<{ success: boolean; offer: CourseOfferItem }>(
        `/api/syncrolum/memberships/offers/${selectedOffer.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: selectedOffer.title,
            slug: selectedOffer.slug,
            description: selectedOffer.description,
            pricingType: selectedOffer.pricingType,
            price: selectedOffer.price,
            currency: selectedOffer.currency,
            customPriceDisplay: selectedOffer.customPriceDisplay,
            isTestMode: selectedOffer.isTestMode,
            published: selectedOffer.published,
            checkoutPosterUrl: selectedOffer.checkoutPosterUrl,
            checkoutLogoUrl: selectedOffer.checkoutLogoUrl,
            requirePhone: selectedOffer.requirePhone,
            requireAddress: selectedOffer.requireAddress,
            termsType: selectedOffer.termsType,
            customTermsText: selectedOffer.customTermsText,
          }),
        },
      );
      if (res.offer) {
        setSelectedOffer({ ...selectedOffer, ...res.offer });
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
        reloadOffers();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingOffer(false);
    }
  }

  async function handleAddUpsell(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOffer || !upsellTitle.trim()) return;
    setAddingUpsell(true);
    try {
      await api(`/api/syncrolum/memberships/offers/${selectedOffer.id}/upsells`, {
        method: 'POST',
        body: JSON.stringify({
          title: upsellTitle.trim(),
          price: upsellPrice,
          currency: selectedOffer.currency,
        }),
      });
      setUpsellModal(false);
      setUpsellTitle('');
      // Recharger l'offre
      const res = await api<{ offer: CourseOfferItem }>(
        `/api/syncrolum/memberships/offers/${selectedOffer.id}`,
      );
      if (res.offer) setSelectedOffer(res.offer);
    } catch (err) {
      console.error(err);
    } finally {
      setAddingUpsell(false);
    }
  }

  async function handleDeleteUpsell(upsellId: string) {
    if (!selectedOffer) return;
    try {
      await api(
        `/api/syncrolum/memberships/offers/${selectedOffer.id}/upsells?upsellId=${upsellId}`,
        {
          method: 'DELETE',
        },
      );
      const res = await api<{ offer: CourseOfferItem }>(
        `/api/syncrolum/memberships/offers/${selectedOffer.id}`,
      );
      if (res.offer) setSelectedOffer(res.offer);
    } catch (err) {
      console.error(err);
    }
  }

  // VUE ÉDITEUR CHECKOUT EN ÉCRAN SCINDÉ
  if (selectedOffer) {
    const offerRelativeUrl = `/portal/${portalSlug}/offers/${selectedOffer.slug || selectedOffer.id}`;
    const offerCheckoutUrl = origin ? `${origin}${offerRelativeUrl}` : offerRelativeUrl;

    return (
      <div className="space-y-6">
        {/* Header Écran scindé */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedOffer(null)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Retour aux offres"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{selectedOffer.title}</h3>
                {selectedOffer.isTestMode && (
                  <span className="text-xs px-2 py-0.5 rounded font-medium bg-amber-50 text-amber-700">
                    Mode Test Actif
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 font-mono mt-0.5 truncate max-w-md">
                {offerCheckoutUrl}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(offerCheckoutUrl);
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 2000);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedUrl ? 'Lien copié !' : 'Copier le lien'}
            </button>
            <a
              href={offerCheckoutUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 transition flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Tester le Checkout
            </a>
            <button
              onClick={handleSaveOfferCheckout}
              disabled={savingOffer}
              className="px-4 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
            >
              {savingOffer ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {savingOffer ? 'Enregistrement...' : 'Enregistrer le Checkout'}
            </button>
          </div>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Paramètres du Checkout et upsells enregistrés avec succès !
          </div>
        )}

        {/* ÉCRAN SCINDÉ (FORMULAIRE À GAUCHE | APERÇU DIRECT À DROITE) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* COLONNE GAUCHE : FORMULAIRE */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-5">
            <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Configuration du Bon de Commande
            </h4>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Titre de l’offre
              </label>
              <input
                type="text"
                value={selectedOffer.title}
                onChange={(e) => setSelectedOffer({ ...selectedOffer, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Type de tarif
                </label>
                <select
                  value={selectedOffer.pricingType}
                  onChange={(e) =>
                    setSelectedOffer({
                      ...selectedOffer,
                      pricingType: e.target.value as 'FREE' | 'ONE_TIME' | 'RECURRING',
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
                >
                  <option value="FREE">Gratuit</option>
                  <option value="ONE_TIME">Paiement unique</option>
                  <option value="RECURRING">Abonnement</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Prix</label>
                <input
                  type="number"
                  min="0"
                  value={selectedOffer.price}
                  onChange={(e) =>
                    setSelectedOffer({ ...selectedOffer, price: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Devise</label>
                <select
                  value={selectedOffer.currency}
                  onChange={(e) => setSelectedOffer({ ...selectedOffer, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
                >
                  <option value="XOF">XOF (FCFA)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Affiche (Poster URL)
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={selectedOffer.checkoutPosterUrl || ''}
                  onChange={(e) =>
                    setSelectedOffer({ ...selectedOffer, checkoutPosterUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Logo Checkout (URL)
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={selectedOffer.checkoutLogoUrl || ''}
                  onChange={(e) =>
                    setSelectedOffer({ ...selectedOffer, checkoutLogoUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {/* Champs coordonnées obligatoires */}
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg space-y-2">
              <span className="text-xs font-semibold text-slate-800">
                Coordonnées du client à la commande :
              </span>
              <div className="flex items-center gap-4 text-xs text-slate-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedOffer.requirePhone}
                    onChange={(e) =>
                      setSelectedOffer({ ...selectedOffer, requirePhone: e.target.checked })
                    }
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span>Exiger le numéro de téléphone</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedOffer.requireAddress}
                    onChange={(e) =>
                      setSelectedOffer({ ...selectedOffer, requireAddress: e.target.checked })
                    }
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span>Exiger l’adresse postale</span>
                </label>
              </div>
            </div>

            {/* Mode Test */}
            <div className="flex items-center justify-between p-3 border border-amber-200 bg-amber-50/50 rounded-lg">
              <div>
                <div className="text-xs font-semibold text-amber-900">Activer le Mode Test</div>
                <div className="text-[11px] text-amber-700">
                  Permet de simuler des paiements sans débit réel.
                </div>
              </div>
              <input
                type="checkbox"
                checked={selectedOffer.isTestMode}
                onChange={(e) =>
                  setSelectedOffer({ ...selectedOffer, isTestMode: e.target.checked })
                }
                className="h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
            </div>

            {/* Bloc Upsells */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  Upsells & Ventes Additionnelles ({(selectedOffer.upsells || []).length})
                </span>
                <button
                  type="button"
                  onClick={() => setUpsellModal(true)}
                  className="px-2.5 py-1 text-xs font-medium text-teal-700 bg-teal-50 rounded hover:bg-teal-100 transition"
                >
                  + Ajouter un Upsell
                </button>
              </div>

              {(selectedOffer.upsells || []).length === 0 ? (
                <div className="text-xs text-slate-400 italic">
                  Aucun upsell configuré pour ce checkout.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedOffer.upsells?.map((u) => (
                    <div
                      key={u.id}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">{u.title}</div>
                        <div className="text-teal-700 font-mono font-bold">
                          +{u.price} {u.currency}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteUpsell(u.id)}
                        className="text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* COLONNE DROITE : APERÇU DIRECT EN TEMPS RÉEL DU CHECKOUT */}
          <div className="bg-slate-100 p-5 rounded-xl border border-slate-200 sticky top-4">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center justify-between">
              <span>Aperçu en direct (Apprenant)</span>
              <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                Prévisualisation
              </span>
            </div>

            <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
              {/* Poster ou Image */}
              {selectedOffer.checkoutPosterUrl ? (
                <div className="h-32 bg-slate-200 overflow-hidden">
                  <img
                    src={selectedOffer.checkoutPosterUrl}
                    alt="Poster"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-24 bg-gradient-to-r from-teal-600 to-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                  {selectedOffer.title}
                </div>
              )}

              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h5 className="text-sm font-bold text-slate-900">{selectedOffer.title}</h5>
                    <div className="text-xs text-slate-500">Accès immédiat après validation</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-teal-700">
                      {selectedOffer.pricingType === 'FREE'
                        ? 'Gratuit'
                        : `${selectedOffer.price} ${selectedOffer.currency}`}
                    </div>
                  </div>
                </div>

                {/* Simulation des champs de saisie */}
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-slate-500 text-[11px]">Email</label>
                    <input
                      type="text"
                      disabled
                      placeholder="apprenant@exemple.com"
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-slate-600 text-xs"
                    />
                  </div>
                  {selectedOffer.requirePhone && (
                    <div>
                      <label className="text-slate-500 text-[11px]">Numéro de téléphone</label>
                      <input
                        type="text"
                        disabled
                        placeholder="+225 07 00 00 00 00"
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-slate-600 text-xs"
                      />
                    </div>
                  )}
                  {selectedOffer.requireAddress && (
                    <div>
                      <label className="text-slate-500 text-[11px]">Adresse de facturation</label>
                      <input
                        type="text"
                        disabled
                        placeholder="Abidjan, Cocody..."
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-slate-600 text-xs"
                      />
                    </div>
                  )}
                </div>

                {/* Simulation Passerelles de Paiement */}
                {selectedOffer.pricingType !== 'FREE' && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-semibold text-slate-700 block">
                      Moyen de paiement :
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 border-2 border-teal-600 bg-teal-50/50 rounded-lg font-semibold text-teal-800 flex items-center justify-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                        Mobile Money
                      </div>
                      <div className="p-2 border border-slate-200 bg-white rounded-lg text-slate-600 flex items-center justify-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                        Carte / Stripe
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 bg-teal-600 text-white rounded-lg text-xs font-bold shadow-sm"
                >
                  {selectedOffer.pricingType === 'FREE'
                    ? 'Accéder Gratuitement'
                    : `Payer ${selectedOffer.price} ${selectedOffer.currency}`}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* MODALE AJOUT UPSELL */}
        {upsellModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900">Ajouter une Offre Upsell</h4>
                <button
                  onClick={() => setUpsellModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleAddUpsell} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Titre de l’Upsell
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ex: Session de Coaching Privé 1-on-1"
                    value={upsellTitle}
                    onChange={(e) => setUpsellTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prix additionnel ({selectedOffer.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={upsellPrice}
                    onChange={(e) => setUpsellPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingUpsell}
                  className="w-full py-2 bg-teal-600 text-white rounded-lg text-xs font-medium hover:bg-teal-700 transition flex items-center justify-center gap-2"
                >
                  {addingUpsell ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Ajouter au Checkout
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // VUE LISTE DES OFFRES
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher une offre commerciale..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white shadow-sm"
          />
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Créer une Offre
        </button>
      </div>

      {offers.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-xl space-y-3">
          <Tag className="w-10 h-10 text-teal-600 mx-auto opacity-70" />
          <h4 className="text-sm font-bold text-slate-900">Aucune offre commerciale</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Créez une offre pour packager une ou plusieurs formations, définir vos tarifs et générer
            vos pages de paiement personnalisées.
          </p>
          <button
            onClick={() => setCreateModal(true)}
            className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition inline-flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer ma première offre
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {offers.map((offer) => (
            <div
              key={offer.id}
              onClick={() => setSelectedOffer(offer)}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-500 hover:shadow-md transition cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      offer.pricingType === 'FREE'
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-teal-50 text-teal-700'
                    }`}
                  >
                    {offer.pricingType === 'FREE' ? 'GRATUIT' : `${offer.price} ${offer.currency}`}
                  </span>
                  {offer.isTestMode && (
                    <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                      Test
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition line-clamp-1">
                  {offer.title}
                </h4>

                <div className="text-xs text-slate-500 mt-2">
                  {(offer.products || []).length} formation(s) incluse(s)
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>{(offer.upsells || []).length} upsell(s)</span>
                <span className="text-teal-600 font-semibold group-hover:translate-x-0.5 transition">
                  Modifier le Checkout →
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALE CRÉATION OFFRE */}
      {createModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-teal-600" />
                Nouvelle Offre Commerciale
              </h4>
              <button
                onClick={() => setCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOffer} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Titre de l’offre
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Pack Démarrage VIP"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tarification
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'FREE', label: 'Gratuit' },
                    { id: 'ONE_TIME', label: 'Paiement Unique' },
                    { id: 'RECURRING', label: 'Abonnement' },
                  ].map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setCreateType(t.id as 'FREE' | 'ONE_TIME' | 'RECURRING')}
                      className={`p-2 rounded-lg border text-center cursor-pointer font-medium transition ${
                        createType === t.id
                          ? 'border-teal-600 bg-teal-50 text-teal-900'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {t.label}
                    </div>
                  ))}
                </div>
              </div>

              {createType !== 'FREE' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Prix</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={createPrice}
                      onChange={(e) => setCreatePrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Devise</label>
                    <select
                      value={createCurrency}
                      onChange={(e) => setCreateCurrency(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
                    >
                      <option value="XOF">XOF (FCFA)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="USD">USD ($)</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Formations incluses
                </label>
                <div className="max-h-32 overflow-y-auto space-y-1.5 border border-slate-200 rounded-lg p-2">
                  {availableCourses.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={createProductIds.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) setCreateProductIds([...createProductIds, c.id]);
                          else setCreateProductIds(createProductIds.filter((id) => id !== c.id));
                        }}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2"
              >
                {creating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Créer l’offre et Ouvrir le Checkout
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
