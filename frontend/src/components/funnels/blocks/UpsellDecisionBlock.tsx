'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, Loader2, ShieldCheck } from 'lucide-react';

export interface UpsellDecisionBlockProps {
  offerId: string;
  offerName?: string | undefined;
  priceXof?: number | undefined;
  acceptLabel?: string | undefined;
  declineLabel?: string | undefined;
  showProgressSteps?: boolean | undefined;
  funnelId?: string | undefined;
  stepId?: string | undefined;
  nextStepUrl?: string | undefined;
  altStepUrl?: string | undefined;
  parentOrderId?: string | undefined;
}

export function UpsellDecisionBlock({
  offerId,
  offerName = 'Programme Accélérateur Coaching VIP',
  priceXof = 35000,
  acceptLabel,
  declineLabel = 'Non merci, je refuse cette opportunité et je finalise mon inscription',
  showProgressSteps = true,
  funnelId,
  stepId,
  nextStepUrl,
  altStepUrl,
  parentOrderId,
}: UpsellDecisionBlockProps) {
  const router = useRouter();
  const [loadingAccept, setLoadingAccept] = useState(false);
  const [loadingDecline, setLoadingDecline] = useState(false);

  const handleAccept = async () => {
    setLoadingAccept(true);
    try {
      if (funnelId && stepId) {
        // Track accept
        await fetch('/api/public/funnels/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            funnelId,
            stepId,
            eventType: 'UPSELL_ACCEPT',
            revenueXof: priceXof,
            sessionId:
              window.sessionStorage?.getItem('syncrolum_funnel_session') || `fs_${Date.now()}`,
          }),
        }).catch(() => {});

        // Direct checkout call
        const res = await fetch('/api/public/funnels/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            funnelId,
            stepId,
            mainOfferId: offerId,
            acceptOrderBump: false,
            parentOrderId: parentOrderId || undefined,
            customer: {
              name: 'Client Upsell',
              email: 'client@syncrolum.app',
            },
          }),
        });

        const data = await res.json();
        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return;
        }
      }

      if (nextStepUrl) {
        router.push(nextStepUrl);
      } else {
        alert('Offre ajoutée avec succès !');
      }
    } catch {
      alert('Une erreur est survenue.');
    } finally {
      setLoadingAccept(false);
    }
  };

  const handleDecline = async () => {
    setLoadingDecline(true);
    try {
      if (funnelId && stepId) {
        await fetch('/api/public/funnels/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            funnelId,
            stepId,
            eventType: 'UPSELL_DECLINE',
            sessionId:
              window.sessionStorage?.getItem('syncrolum_funnel_session') || `fs_${Date.now()}`,
          }),
        }).catch(() => {});
      }

      if (altStepUrl) {
        router.push(altStepUrl);
      } else if (nextStepUrl) {
        router.push(nextStepUrl);
      }
    } finally {
      setLoadingDecline(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-white rounded-3xl shadow-2xl border-2 border-indigo-500/20 p-6 sm:p-8 text-center space-y-6">
      {showProgressSteps && (
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 py-1.5 px-4 rounded-full max-w-fit mx-auto">
          <span>Étape 2 sur 3 : Personnalisation de votre commande</span>
        </div>
      )}

      <div>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900">{offerName}</h3>
        <div className="text-3xl font-black text-indigo-950 my-2">
          +{priceXof.toLocaleString('fr-FR')} F CFA
        </div>
        <p className="text-xs text-slate-500">
          Facturation unique · Disponible uniquement sur cette page avant confirmation définitive
        </p>
      </div>

      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={handleAccept}
          disabled={loadingAccept || loadingDecline}
          className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-black text-base sm:text-lg shadow-xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loadingAccept ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Traitement de l&apos;offre...</span>
            </>
          ) : (
            <>
              <Zap className="w-5 h-5 fill-white" />
              <span>
                {acceptLabel ||
                  `OUI ! Ajouter cette offre (+${priceXof.toLocaleString('fr-FR')} F)`}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDecline}
          disabled={loadingAccept || loadingDecline}
          className="w-full py-2.5 px-4 text-xs font-semibold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
        >
          {declineLabel}
        </button>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        <span>Garantie Satisfait ou Remboursé 14 jours</span>
      </div>
    </div>
  );
}
