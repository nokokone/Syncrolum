'use client';

import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ExternalLink,
  Sparkles,
} from 'lucide-react';

type Plan = 'AGENCY_STARTER' | 'AGENCY_GROWTH' | 'AGENCY_UNLIMITED';

type Toast = { kind: 'success' | 'error'; text: string } | null;

const PLANS: Array<{
  slug: Plan;
  label: string;
  quota: string;
  tagline: string;
  highlight?: boolean;
}> = [
  {
    slug: 'AGENCY_STARTER',
    label: 'Starter',
    quota: 'Jusqu’à 3 sous-comptes',
    tagline: 'Pour lancer votre agence avec un portefeuille initial.',
  },
  {
    slug: 'AGENCY_GROWTH',
    label: 'Unlimited / Growth',
    quota: 'Sous-comptes illimités',
    tagline: 'Tout le plan Starter + les autres avantages.',
    highlight: true,
  },
  {
    slug: 'AGENCY_UNLIMITED',
    label: 'Scale / SaaS Pro',
    quota: 'Sous-comptes illimités',
    tagline: 'Tout le plan Unlimited / Growth + les autres avantages.',
  },
];

export function AgencyBillingClient({ hasSubscription }: { hasSubscription: boolean }) {
  const [toast, setToast] = useState<Toast>(null);
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 4000);
  }

  // Pick up ?checkout=success|cancel from the Stripe return URL.
  useEffect(() => {
    const url = new URL(window.location.href);
    const r = url.searchParams.get('checkout');
    if (r === 'success') {
      flash({
        kind: 'success',
        text: 'Paiement validé. Votre abonnement sera synchronisé dans quelques secondes.',
      });
      url.searchParams.delete('checkout');
      window.history.replaceState({}, '', url.toString());
    } else if (r === 'cancel') {
      flash({ kind: 'error', text: 'Checkout annulé.' });
      url.searchParams.delete('checkout');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  async function subscribe(plan: Plan) {
    setLoadingPlan(plan);
    try {
      const res = await api<{ url: string }>('/api/syncrolum/agency-billing/checkout', {
        method: 'POST',
        body: { plan },
      });
      window.location.href = res.url;
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? ((err as { message?: string }).message ?? err.code)
          : 'Impossible de démarrer le checkout.';
      flash({ kind: 'error', text: msg });
      setLoadingPlan(null);
    }
  }

  async function openPortal() {
    setPortalLoading(true);
    try {
      const res = await api<{ url: string }>('/api/syncrolum/agency-billing/portal', {
        method: 'POST',
      });
      window.open(res.url, '_blank', 'noopener');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? ((err as { message?: string }).message ?? err.code)
          : 'Portail indisponible.';
      flash({ kind: 'error', text: msg });
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <>
      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.text}
        </div>
      )}

      {hasSubscription && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-5">
          <div>
            <p className="text-sm font-semibold text-ink-900">Gérer mon abonnement</p>
            <p className="mt-1 text-xs text-ink-600">
              Portail Stripe — changer de plan, modifier le moyen de paiement, télécharger les
              factures, résilier.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void openPortal()}
            disabled={portalLoading}
            className="btn btn-secondary"
          >
            {portalLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="h-4 w-4" />
            )}
            Ouvrir le portail
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.slug}
            className={`relative rounded-xl border p-5 ${
              p.highlight ? 'border-brand-300 bg-brand-50/40 shadow-sm' : 'border-ink-200 bg-white'
            }`}
          >
            {p.highlight && (
              <span className="absolute -top-2 right-4 inline-flex items-center gap-1 rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-medium text-white">
                <Sparkles className="h-3 w-3" />
                Populaire
              </span>
            )}
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{p.label}</p>
            <p className="mt-1 text-xl font-bold text-ink-900">{p.quota}</p>
            <p className="mt-2 text-sm text-ink-600">{p.tagline}</p>
            <button
              type="button"
              onClick={() => void subscribe(p.slug)}
              disabled={loadingPlan !== null}
              className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
                p.highlight
                  ? 'bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50'
                  : 'bg-ink-900 text-white hover:bg-ink-800 disabled:opacity-50'
              }`}
            >
              {loadingPlan === p.slug ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              {hasSubscription ? 'Changer vers ce plan' : 'Choisir ce plan'}
            </button>
          </div>
        ))}
      </div>

      {!hasSubscription && (
        <p className="mt-4 text-xs text-ink-500">
          Essai gratuit 14 jours sur le premier abonnement. Résiliable à tout moment via le portail
          Stripe.
        </p>
      )}
    </>
  );
}
