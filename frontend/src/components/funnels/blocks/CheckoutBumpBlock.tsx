'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Zap, Smartphone, CreditCard, ShieldCheck, Loader2, AlertCircle } from 'lucide-react';

export interface CheckoutBumpBlockProps {
  mainOfferId: string;
  bumpOfferId?: string | undefined;
  bumpHeadline?: string | undefined;
  bumpDescription?: string | undefined;
  providers?: Array<'BICTORYS' | 'STRIPE'> | undefined;
  title?: string | undefined;
  mainOfferPriceXof?: number | undefined;
  bumpOfferPriceXof?: number | undefined;
  mainOfferName?: string | undefined;
  bumpOfferName?: string | undefined;
  funnelId?: string | undefined;
  stepId?: string | undefined;
  redirectUrl?: string | undefined;
}

export function CheckoutBumpBlock({
  mainOfferId,
  bumpOfferId,
  bumpHeadline = 'Offre exclusive en 1 clic (Order Bump)',
  bumpDescription = 'Cochez cette case pour ajouter le Kit Audio Accélérateur de Clôture à votre commande.',
  providers = ['BICTORYS', 'STRIPE'],
  title = 'Finalisez votre commande sécurisée',
  mainOfferPriceXof = 25000,
  bumpOfferPriceXof = 7500,
  mainOfferName = 'Pack Formation Clé-en-main',
  bumpOfferName = 'Kit Audio Accélérateur',
  funnelId,
  stepId,
  redirectUrl,
}: CheckoutBumpBlockProps) {
  const router = useRouter();
  const [acceptBump, setAcceptBump] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [provider, setProvider] = useState<'BICTORYS' | 'STRIPE'>(providers[0] || 'BICTORYS');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalAmountXof = mainOfferPriceXof + (acceptBump ? bumpOfferPriceXof : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) {
      setErrorMsg('Veuillez renseigner votre nom et votre adresse email.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      if (funnelId && stepId) {
        const sId =
          window.sessionStorage?.getItem('syncrolum_funnel_session') || `fs_${Date.now()}`;
        const res = await fetch('/api/public/funnels/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            funnelId,
            stepId,
            mainOfferId,
            acceptOrderBump: acceptBump,
            provider,
            customer: {
              name,
              email,
              phone: phone || undefined,
            },
            sessionId: sId,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.message || data.error || 'Erreur lors de l’initialisation de la commande.',
          );
        }

        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return;
        } else if (data.nextStepUrl) {
          router.push(data.nextStepUrl);
          return;
        }
      }

      if (redirectUrl) {
        router.push(redirectUrl);
      } else {
        alert(
          `Commande validée pour un montant de ${totalAmountXof.toLocaleString('fr-FR')} F CFA !`,
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="checkout"
      className="w-full max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden"
    >
      <div className="bg-slate-900 text-white p-6 sm:p-7 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            Formulaire Sécurisé 256-bit
          </span>
          <h3 className="text-xl sm:text-2xl font-black mt-0.5">{title}</h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Garantie Satisfait</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Recap */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
          <div>
            <div className="font-bold text-slate-900 text-sm">{mainOfferName}</div>
            <div className="text-xs text-slate-500">Accès direct et illimité</div>
          </div>
          <div className="text-base font-black text-indigo-950">
            {mainOfferPriceXof.toLocaleString('fr-FR')} F CFA
          </div>
        </div>

        {/* ORDER BUMP (CASE A COCHER AVEC BORDURE POINTILLEE JAUNE/ROUGE) */}
        {bumpOfferId && (
          <div className="relative rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/70 p-4 sm:p-5 transition-all hover:bg-amber-50">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="blockBumpCheck"
                checked={acceptBump}
                onChange={(e) => setAcceptBump(e.target.checked)}
                className="mt-1 h-5 w-5 rounded border-amber-400 text-amber-600 focus:ring-amber-500 cursor-pointer shrink-0"
              />
              <label htmlFor="blockBumpCheck" className="cursor-pointer">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-amber-800">
                  <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                  <span>{bumpHeadline}</span>
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5">
                  OUI, ajouter &ldquo;{bumpOfferName}&rdquo; pour seulement{' '}
                  <span className="text-amber-700 underline font-black">
                    +{bumpOfferPriceXof.toLocaleString('fr-FR')} F CFA
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{bumpDescription}</p>
              </label>
            </div>
          </div>
        )}

        {/* Contact fields */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Nom complet *
            </label>
            <input
              type="text"
              required
              placeholder="ex: Jean-Marc Kouadio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Adresse Email *
            </label>
            <input
              type="email"
              required
              placeholder="jeanmarc@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Numéro Mobile Money (WhatsApp)
            </label>
            <input
              type="tel"
              placeholder="+225 07 00 00 00 00"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Payment Provider Toggle */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Moyen de paiement :
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setProvider('BICTORYS')}
              className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                provider === 'BICTORYS'
                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <Smartphone className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Mobile Money</div>
                <div className="text-[10px] text-slate-500">Wave, OM, MTN</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setProvider('STRIPE')}
              className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                provider === 'STRIPE'
                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <CreditCard className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Carte Bancaire</div>
                <div className="text-[10px] text-slate-500">Visa, Mastercard</div>
              </div>
            </button>
          </div>
        </div>

        {/* Total & Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold text-base shadow-xl shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Traitement de la commande...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Payer maintenant ({totalAmountXof.toLocaleString('fr-FR')} F CFA)</span>
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-slate-400 mt-2">
            Paiement 100% sécurisé par Bictorys / Stripe · Accès immédiat
          </p>
        </div>
      </form>
    </div>
  );
}
