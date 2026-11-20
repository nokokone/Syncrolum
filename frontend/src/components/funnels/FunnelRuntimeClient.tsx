'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CreditCard,
  Smartphone,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Loader2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BlockRenderer } from '@/components/sites/BlockRenderer';
import type { Block } from '@/lib/syncrolum/site-blocks';

export interface FunnelOfferDto {
  id: string;
  name: string;
  headline: string | null;
  description: string | null;
  type: string; // MAIN, ORDER_BUMP, UPSELL, DOWNSELL, SUBSCRIPTION
  priceXof: number;
  compareAtXof: number | null;
  courseId: string | null;
  applyTag: string | null;
}

export interface FunnelStepDto {
  id: string;
  funnelId: string;
  name: string;
  slug: string;
  type: string;
  orderIndex: number;
  contentJson: Block[];
  variantBJson: Block[] | null;
  abTrafficSplit: number;
  nextStepId: string | null;
  altStepId: string | null;
  offers: FunnelOfferDto[];
}

interface FunnelRuntimeClientProps {
  funnel: {
    id: string;
    name: string;
    slug: string;
    type: string;
    organization: {
      id: string;
      slug: string;
      name: string;
    };
  };
  step: FunnelStepDto;
  variant: 'A' | 'B';
  nextStepSlug: string | null;
  altStepSlug: string | null;
  brand: {
    name: string;
    logoUrl?: string | null;
    primaryColor?: string | null;
  };
}

export function FunnelRuntimeClient({
  funnel,
  step,
  variant,
  nextStepSlug,
  altStepSlug,
  brand: _brand,
}: FunnelRuntimeClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Query params
  const orderIdParam = searchParams.get('orderId');
  const canceledParam = searchParams.get('canceled');

  // Session & Tracking
  const [sessionId, setSessionId] = useState<string>('');

  useEffect(() => {
    let sId = window.sessionStorage.getItem('syncrolum_funnel_session');
    if (!sId) {
      sId = `fs_${Math.random().toString(36).substring(2, 12)}_${Date.now()}`;
      window.sessionStorage.setItem('syncrolum_funnel_session', sId);
    }
    setSessionId(sId);

    // Track VIEW
    fetch('/api/public/funnels/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: funnel.id,
        stepId: step.id,
        type: 'VIEW',
        variant,
        sessionId: sId,
      }),
    }).catch(() => {});
  }, [funnel.id, step.id, variant]);

  // Offers
  const mainOffer = step.offers.find((o) => o.type === 'MAIN') ?? step.offers[0] ?? null;
  const bumpOffer = step.offers.find((o) => o.type === 'ORDER_BUMP') ?? null;
  const upsellOffer = step.offers.find((o) => o.type === 'UPSELL') ?? step.offers[0] ?? null;
  const downsellOffer = step.offers.find((o) => o.type === 'DOWNSELL') ?? step.offers[0] ?? null;

  // Checkout State
  const [acceptBump, setAcceptBump] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentProvider, setPaymentProvider] = useState<'BICTORYS' | 'STRIPE'>('BICTORYS');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Optin State
  const [optinName, setOptinName] = useState('');
  const [optinEmail, setOptinEmail] = useState('');
  const [optinPhone, setOptinPhone] = useState('');
  const [optinLoading, setOptinLoading] = useState(false);

  // Upsell / Downsell State
  const [upsellLoading, setUpsellLoading] = useState(false);

  // Active blocks for variant
  const blocks =
    variant === 'B' && Array.isArray(step.variantBJson) && step.variantBJson.length > 0
      ? step.variantBJson
      : step.contentJson;

  // Total price computation
  const mainPrice = mainOffer ? mainOffer.priceXof : 0;
  const bumpPrice = acceptBump && bumpOffer ? bumpOffer.priceXof : 0;
  const totalPrice = mainPrice + bumpPrice;

  // Opt-in handler
  const handleOptinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optinEmail) return;
    setOptinLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/public/funnels/optin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnelId: funnel.id,
          stepId: step.id,
          name: optinName || undefined,
          email: optinEmail,
          phone: optinPhone || undefined,
          sessionId,
          variant,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la soumission.');
      }

      if (data.nextStepUrl) {
        startTransition(() => {
          router.push(data.nextStepUrl);
        });
      } else if (nextStepSlug) {
        startTransition(() => {
          router.push(`/f/${funnel.organization.slug}/${funnel.slug}/${nextStepSlug}`);
        });
      } else {
        alert('Inscription validée avec succès !');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setOptinLoading(false);
    }
  };

  // Checkout handler (Order Bump support)
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mainOffer) {
      setErrorMsg('Aucune offre disponible pour le paiement.');
      return;
    }
    if (!customerEmail || !customerName) {
      setErrorMsg('Veuillez renseigner votre nom et votre email.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/public/funnels/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnelId: funnel.id,
          stepId: step.id,
          mainOfferId: mainOffer.id,
          acceptOrderBump: acceptBump,
          provider: paymentProvider,
          customer: {
            name: customerName,
            email: customerEmail,
            phone: customerPhone || undefined,
          },
          sessionId,
          variant,
          parentOrderId: orderIdParam || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Échec de la validation de commande');
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else if (data.nextStepUrl) {
        startTransition(() => {
          router.push(data.nextStepUrl);
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Une erreur est survenue');
      setSubmitting(false);
    }
  };

  // Upsell Accept Handler
  const handleUpsellAccept = async () => {
    const offerToCharge = step.type === 'DOWNSELL' ? downsellOffer : upsellOffer;
    if (!offerToCharge) return;

    setUpsellLoading(true);
    setErrorMsg(null);

    try {
      // Track accept event
      await fetch('/api/public/funnels/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnelId: funnel.id,
          stepId: step.id,
          type: 'UPSELL_ACCEPT',
          variant,
          sessionId,
          orderId: orderIdParam || undefined,
        }),
      }).catch(() => {});

      // Initiate checkout for upsell
      const res = await fetch('/api/public/funnels/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnelId: funnel.id,
          stepId: step.id,
          mainOfferId: offerToCharge.id,
          acceptOrderBump: false,
          provider: paymentProvider,
          customer: {
            name: customerName || 'Client Upsell',
            email: customerEmail || 'client@example.com',
            phone: customerPhone || undefined,
          },
          sessionId,
          variant,
          parentOrderId: orderIdParam || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Erreur lors de la commande Upsell');
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else if (nextStepSlug) {
        router.push(
          `/f/${funnel.organization.slug}/${funnel.slug}/${nextStepSlug}?orderId=${orderIdParam || data.orderId}`,
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur');
      setUpsellLoading(false);
    }
  };

  // Upsell Decline Handler
  const handleUpsellDecline = async () => {
    // Track decline event
    await fetch('/api/public/funnels/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: funnel.id,
        stepId: step.id,
        type: 'UPSELL_DECLINE',
        variant,
        sessionId,
        orderId: orderIdParam || undefined,
      }),
    }).catch(() => {});

    // Route to altStep (e.g. Downsell) or next step
    const targetSlug = altStepSlug || nextStepSlug;
    if (targetSlug) {
      router.push(
        `/f/${funnel.organization.slug}/${funnel.slug}/${targetSlug}${orderIdParam ? `?orderId=${orderIdParam}` : ''}`,
      );
    } else {
      router.push(`/f/${funnel.organization.slug}/${funnel.slug}/merci`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col justify-between">
      {/* Top Banner if canceled */}
      {canceledParam && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 text-center text-sm font-medium text-amber-800 flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600" />
          <span>Le paiement a été interrompu. Vous pouvez reprendre ou changer de méthode.</span>
        </div>
      )}

      {/* Render CMS blocks if present */}
      {blocks.length > 0 && (
        <div className="w-full">
          <BlockRenderer blocks={blocks} siteId={funnel.id} />
        </div>
      )}

      {/* Interactive Module Panels based on Step Type */}
      <div className="max-w-4xl mx-auto w-full px-4 py-10">
        {/* CASE 1: OPTIN STEP */}
        {step.type === 'OPTIN' && (
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8 sm:p-10 max-w-xl mx-auto">
            <div className="text-center mb-8">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Sparkles className="w-3.5 h-3.5" /> Accès Immédiat
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
                {step.name}
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Remplissez vos coordonnées ci-dessous pour débloquer votre accès sans attendre.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleOptinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Votre Prénom & Nom
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Jean Dupont"
                  value={optinName}
                  onChange={(e) => setOptinName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 text-sm shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Votre Adresse Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="jean@example.com"
                  value={optinEmail}
                  onChange={(e) => setOptinEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 text-sm shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Numéro WhatsApp (recommandé)
                </label>
                <input
                  type="tel"
                  placeholder="+225 07 00 00 00 00"
                  value={optinPhone}
                  onChange={(e) => setOptinPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 text-sm shadow-sm"
                />
              </div>

              <button
                type="submit"
                disabled={optinLoading || isPending}
                className="w-full mt-4 py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {optinLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Traitement en cours...
                  </>
                ) : (
                  <>
                    <span>Continuer vers l&apos;étape suivante</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* CASE 2: CHECKOUT STEP WITH ORDER BUMP */}
        {(step.type === 'CHECKOUT' || (step.type === 'SALES_PAGE' && mainOffer)) && mainOffer && (
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Commande sécurisée 256-bit
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">{step.name}</h2>
                </div>
                <div className="hidden sm:flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full text-xs text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Garantie 100% Satisfait</span>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-10 grid gap-8 lg:grid-cols-12">
              {/* Order Summary & Offer Specs */}
              <div className="lg:col-span-5 space-y-6 lg:border-r lg:border-slate-100 lg:pr-8">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Votre Offre
                  </h3>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-slate-900 text-base">{mainOffer.name}</h4>
                        {mainOffer.description && (
                          <p className="text-xs text-slate-600 mt-1 line-clamp-3">
                            {mainOffer.description}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-black text-indigo-950">
                          {mainOffer.priceXof.toLocaleString('fr-FR')} F
                        </div>
                        {mainOffer.compareAtXof && (
                          <div className="text-xs text-slate-400 line-through">
                            {mainOffer.compareAtXof.toLocaleString('fr-FR')} F
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* THE ICONIC MLM ORDER BUMP BOX */}
                {bumpOffer && (
                  <div className="relative rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/60 p-5 shadow-sm transition-all hover:bg-amber-50">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        id="orderBumpCheck"
                        checked={acceptBump}
                        onChange={(e) => setAcceptBump(e.target.checked)}
                        className="mt-1 h-5 w-5 rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                      <label htmlFor="orderBumpCheck" className="cursor-pointer">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">
                          <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                          <span>Offre Spéciale en 1 Clic (Order Bump)</span>
                        </div>
                        <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                          OUI, ajouter &ldquo;{bumpOffer.name}&rdquo; pour seulement{' '}
                          <span className="text-amber-700 underline decoration-amber-500">
                            {bumpOffer.priceXof.toLocaleString('fr-FR')} F CFA
                          </span>
                        </p>
                        {bumpOffer.description && (
                          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                            {bumpOffer.description}
                          </p>
                        )}
                      </label>
                    </div>
                  </div>
                )}

                {/* Total Recap */}
                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between">
                  <span className="text-sm font-semibold text-indigo-900">Total à payer :</span>
                  <div className="text-right">
                    <span className="text-2xl font-black text-indigo-950">
                      {totalPrice.toLocaleString('fr-FR')} F CFA
                    </span>
                    <span className="block text-[11px] text-indigo-700 font-medium">
                      {paymentProvider === 'BICTORYS'
                        ? 'Paiement unique Wave / OM / MTN'
                        : 'Facturation par carte bancaire'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Form & Payment Method */}
              <div className="lg:col-span-7">
                <form onSubmit={handleCheckoutSubmit} className="space-y-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Vos Coordonnées de Facturation
                  </h3>

                  {errorMsg && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nom complet *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="ex: Patrick Kouassi"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email * (pour recevoir l&apos;accès)
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="patrick@gmail.com"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Numéro Mobile Money (Wave, Orange, MTN)
                      </label>
                      <input
                        type="tel"
                        placeholder="+225 07 12 34 56 78"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                      />
                    </div>
                  </div>

                  {/* Payment Gateway Toggle */}
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Choisissez votre mode de règlement :
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentProvider('BICTORYS')}
                        className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                          paymentProvider === 'BICTORYS'
                            ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <Smartphone className="w-6 h-6 text-indigo-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <span>Mobile Money</span>
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded font-extrabold">
                              RAPIDE
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">Wave, OM, MTN MoMo</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentProvider('STRIPE')}
                        className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                          paymentProvider === 'STRIPE'
                            ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <CreditCard className="w-6 h-6 text-indigo-600 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">Carte Bancaire</div>
                          <div className="text-[11px] text-slate-500">Visa, Mastercard, Intl</div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full mt-4 py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold text-base shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Génération de la session de paiement...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>
                          Valider ma commande ({totalPrice.toLocaleString('fr-FR')} F CFA)
                        </span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-4 text-xs text-slate-500 pt-2">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" /> Paiement 100% sécurisé
                    </span>
                    <span>•</span>
                    <span>Accès immédiat après validation</span>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* CASE 3: UPSELL / DOWNSELL STEP */}
        {(step.type === 'UPSELL' || step.type === 'DOWNSELL') &&
          (step.type === 'DOWNSELL' ? downsellOffer : upsellOffer) && (
            <div className="bg-white rounded-3xl shadow-2xl border-2 border-indigo-500/20 overflow-hidden max-w-2xl mx-auto">
              <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-indigo-900 text-white p-6 sm:p-8 text-center">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-slate-950 uppercase tracking-wider mb-2">
                  {step.type === 'DOWNSELL'
                    ? 'Dernière Chance Exclusive'
                    : 'Attendez ! Votre commande n&apos;est pas encore terminée'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  {step.type === 'DOWNSELL' ? downsellOffer?.name : upsellOffer?.name}
                </h2>
                <p className="text-sm text-indigo-200 mt-2">
                  {step.type === 'DOWNSELL'
                    ? downsellOffer?.headline ||
                      'Une offre allégée spécialement conçue pour votre réussite'
                    : upsellOffer?.headline ||
                      'Complétez votre achat avec cet accélérateur exclusif'}
                </p>
              </div>

              <div className="p-6 sm:p-8 text-center space-y-6">
                <div className="p-6 rounded-2xl bg-indigo-50/70 border border-indigo-100 max-w-md mx-auto">
                  <div className="text-sm font-semibold text-indigo-900">Prix exclusif :</div>
                  <div className="text-3xl font-black text-indigo-950 my-1">
                    {(step.type === 'DOWNSELL'
                      ? downsellOffer?.priceXof
                      : upsellOffer?.priceXof
                    )?.toLocaleString('fr-FR')}{' '}
                    F CFA
                  </div>
                  {upsellOffer?.compareAtXof && (
                    <div className="text-xs text-slate-400 line-through">
                      Valeur normale : {upsellOffer.compareAtXof.toLocaleString('fr-FR')} F CFA
                    </div>
                  )}
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                    {(step.type === 'DOWNSELL'
                      ? downsellOffer?.description
                      : upsellOffer?.description) ||
                      'Bénéficiez immédiatement de cet accompagnement pour multiplier vos résultats.'}
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{errorMsg}</div>
                )}

                <div className="space-y-3 pt-2">
                  <button
                    onClick={handleUpsellAccept}
                    disabled={upsellLoading}
                    className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {upsellLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" /> Traitement en cours...
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5 fill-white" />
                        <span>OUI ! Ajouter cette offre à ma commande</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleUpsellDecline}
                    disabled={upsellLoading}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    Non merci, je refuse cette offre exceptionnelle et je poursuis vers ma commande
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* CASE 4: THANK YOU STEP */}
        {step.type === 'THANK_YOU' && (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8 sm:p-12 text-center max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center mb-6">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900">{step.name}</h2>
            <p className="text-slate-600 text-sm mt-3 leading-relaxed">
              Félicitations ! Votre commande a été enregistrée avec succès. Vous allez recevoir un
              lien d&apos;accès direct sur votre email et par message WhatsApp.
            </p>

            {orderIdParam && (
              <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 inline-block text-left text-xs font-mono text-slate-600">
                Numéro de commande :{' '}
                <span className="font-bold text-slate-900">{orderIdParam}</span>
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col gap-3">
              <a
                href={`/m/${funnel.organization.slug}`}
                className="w-full py-3 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow transition-all flex items-center justify-center gap-2"
              >
                <span>Accéder à mon espace formation</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Footer Branding */}
      <footer className="border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        <p>
          Propulsé par <span className="font-bold text-slate-700">Syncrolum Funnel Engine</span> ·
          Sécurisé et conforme multi-tenant
        </p>
      </footer>
    </div>
  );
}
