'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  Plus,
  Loader2,
  Lock,
} from 'lucide-react';

interface OfferProps {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  pricingType: string;
  price: number;
  currency: string;
  customPriceDisplay?: string | null;
  checkoutPosterUrl?: string | null;
  checkoutLogoUrl?: string | null;
  requirePhone: boolean;
  requireAddress: boolean;
  termsType: string;
  customTermsText?: string | null;
  products: Array<{
    id: string;
    title: string;
    description?: string | null;
    thumbnailUrl?: string | null;
    lessonsCount: number;
  }>;
  upsells: Array<{
    id: string;
    title: string;
    description?: string | null;
    price: number;
    currency: string;
    targetProductTitle?: string | null;
  }>;
}

export function OfferCheckoutClient({
  portalSlug,
  portalName,
  offer,
}: {
  portalSlug: string;
  portalName: string;
  offer: OfferProps;
}) {
  const isFree = offer.pricingType === 'FREE' || offer.price === 0;

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(offer.termsType === 'NONE');
  const [selectedGateway, setSelectedGateway] = useState<'BICTORYS' | 'STRIPE' | 'PAYPAL'>(
    'BICTORYS',
  );
  const [selectedUpsellIds, setSelectedUpsellIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<{
    accessUrl: string;
    message: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Calcul du montant total avec upsells
  const upsellTotal = offer.upsells
    .filter((u) => selectedUpsellIds.includes(u.id))
    .reduce((sum, u) => sum + u.price, 0);
  const grandTotal = isFree ? 0 : offer.price + upsellTotal;

  function toggleUpsell(id: string) {
    if (selectedUpsellIds.includes(id)) {
      setSelectedUpsellIds(selectedUpsellIds.filter((item) => item !== id));
    } else {
      setSelectedUpsellIds([...selectedUpsellIds, id]);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !fullName.trim()) {
      setErrorMsg('Veuillez renseigner votre nom complet et votre adresse email.');
      return;
    }
    if (offer.requirePhone && !phone.trim()) {
      setErrorMsg('Le numéro de téléphone est requis pour valider cette commande.');
      return;
    }
    if (offer.termsType !== 'NONE' && !termsAccepted) {
      setErrorMsg('Veuillez accepter les conditions générales pour poursuivre.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/public/portal/${portalSlug}/offers/${offer.slug}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          fullName: fullName.trim(),
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          gateway: selectedGateway,
          upsellIds: selectedUpsellIds,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setErrorMsg(data?.error || 'Erreur lors du traitement de votre commande.');
        return;
      }

      setSuccessResult({
        accessUrl: data?.accessUrl || `/portal/${portalSlug}`,
        message: isFree
          ? 'Votre accès gratuit a été activé avec succès !'
          : 'Paiement confirmé ! Votre compte apprenant est immédiatement actif.',
      });
    } catch {
      setErrorMsg('Impossible de finaliser la commande. Veuillez vérifier votre connexion.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 font-sans flex flex-col justify-between">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        {/* En-tête */}
        <div className="flex items-center justify-between">
          <Link
            href={`/portal/${portalSlug}`}
            className="text-xs font-bold text-teal-700 hover:text-teal-800 transition flex items-center gap-1"
          >
            ← Retour à l’accueil {portalName}
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="w-3.5 h-3.5 text-teal-600" />
            <span>Paiement Sécurisé SSL 256-bit</span>
          </div>
        </div>

        {/* Écran scindé : Détails Offre (Gauche) & Formulaire Checkout (Droite) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Colonne Gauche : Récapitulatif Produit & Valeur */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            {offer.checkoutPosterUrl ? (
              <img
                src={offer.checkoutPosterUrl}
                alt={offer.title}
                className="w-full h-44 object-cover rounded-xl"
              />
            ) : (
              <div className="w-full h-36 bg-gradient-to-br from-teal-700 to-teal-900 rounded-xl flex items-center justify-center text-white p-4 text-center">
                <BookOpen className="w-10 h-10 opacity-60" />
              </div>
            )}

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                {isFree ? 'Accès Gratuit' : 'Formation Certifiante'}
              </span>
              <h1 className="text-xl font-bold text-slate-900 mt-2">{offer.title}</h1>
              {offer.description && (
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{offer.description}</p>
              )}
            </div>

            {/* Formations incluses */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ce que vous débloquez :
              </h4>
              <div className="space-y-2">
                {offer.products.map((p) => (
                  <div key={p.id} className="flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-800">{p.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {p.lessonsCount} leçons • Accès à vie
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Récapitulatif */}
            <div className="border-t border-slate-100 pt-4 flex items-baseline justify-between">
              <span className="text-xs font-semibold text-slate-600">Total à régler :</span>
              <span className="text-2xl font-extrabold text-teal-700">
                {isFree
                  ? '0 FCFA'
                  : offer.customPriceDisplay ||
                    `${grandTotal.toLocaleString('fr-FR')} ${offer.currency}`}
              </span>
            </div>
          </div>

          {/* Colonne Droite : Formulaire d'inscription & Paiement */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
            {successResult ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Félicitations !</h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  {successResult.message}
                </p>
                <div className="pt-4">
                  <Link
                    href={successResult.accessUrl}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition shadow-md"
                  >
                    Accéder à ma formation maintenant
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Vos Coordonnées</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Renseignez vos informations pour recevoir vos accès immédiats par email.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nom Complet *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Prénom et Nom"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Adresse Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="votre.email@exemple.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20"
                    />
                  </div>
                </div>

                {offer.requirePhone && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Numéro WhatsApp / Téléphone *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+225 07 00 00 00"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-teal-500"
                    />
                  </div>
                )}

                {offer.requireAddress && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Adresse Postale / Ville
                    </label>
                    <input
                      type="text"
                      placeholder="Abidjan, Côte d'Ivoire"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-teal-500"
                    />
                  </div>
                )}

                {/* Section Upsells optionnels */}
                {offer.upsells.length > 0 && (
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Offres Complémentaires Recommandées
                    </h3>
                    <div className="space-y-2">
                      {offer.upsells.map((upsell) => {
                        const isChecked = selectedUpsellIds.includes(upsell.id);
                        return (
                          <div
                            key={upsell.id}
                            onClick={() => toggleUpsell(upsell.id)}
                            className={`p-3.5 border rounded-xl cursor-pointer transition flex items-center justify-between text-xs ${
                              isChecked
                                ? 'bg-teal-50/60 border-teal-500 text-teal-900'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="rounded text-teal-600 focus:ring-teal-500"
                              />
                              <div>
                                <div className="font-bold text-slate-900">{upsell.title}</div>
                                {upsell.description && (
                                  <div className="text-[11px] text-slate-500">
                                    {upsell.description}
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="font-bold text-teal-700">
                              +{upsell.price.toLocaleString('fr-FR')} {upsell.currency}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Choix de la passerelle de paiement (si payant) */}
                {!isFree && (
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Moyen de paiement
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('BICTORYS')}
                        className={`p-3 border rounded-xl text-left transition flex flex-col justify-between space-y-2 ${
                          selectedGateway === 'BICTORYS'
                            ? 'border-teal-600 bg-teal-50/40 text-teal-900'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                          Mobile Money
                        </div>
                        <span className="text-[10px] text-slate-500">Wave, Orange, MTN, Moov</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedGateway('STRIPE')}
                        className={`p-3 border rounded-xl text-left transition flex flex-col justify-between space-y-2 ${
                          selectedGateway === 'STRIPE'
                            ? 'border-teal-600 bg-teal-50/40 text-teal-900'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <CreditCard className="w-3.5 h-3.5 text-teal-600" />
                          Carte Bancaire
                        </div>
                        <span className="text-[10px] text-slate-500">Visa, Mastercard</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedGateway('PAYPAL')}
                        className={`p-3 border rounded-xl text-left transition flex flex-col justify-between space-y-2 ${
                          selectedGateway === 'PAYPAL'
                            ? 'border-teal-600 bg-teal-50/40 text-teal-900'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <CreditCard className="w-3.5 h-3.5 text-teal-600" />
                          PayPal
                        </div>
                        <span className="text-[10px] text-slate-500">Compte PayPal</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Conditions Générales */}
                {offer.termsType !== 'NONE' && (
                  <div className="flex items-start gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="mt-0.5 rounded text-teal-600 focus:ring-teal-500"
                    />
                    <label htmlFor="terms" className="text-[11px] text-slate-600 leading-tight">
                      {offer.customTermsText ||
                        'J’accepte les conditions générales de vente et d’accès au portail de formation.'}
                    </label>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-4 rounded-xl bg-teal-600 text-white font-bold text-sm hover:bg-teal-700 transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  {isFree
                    ? 'Activer mon accès gratuit immédiatement'
                    : `Payer et accéder (${grandTotal.toLocaleString('fr-FR')} ${offer.currency})`}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
