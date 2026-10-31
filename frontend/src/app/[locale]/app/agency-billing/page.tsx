import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { SetupPage } from '@/components/app/SetupPage';
import { CreditCard, CheckCircle2 } from 'lucide-react';
import { AgencyBillingClient } from './AgencyBillingClient';

export default async function AgencyBillingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const stripeConfigured = !!process.env.STRIPE_SECRET_KEY;
  const sub = await prisma.agencySubscription
    .findUnique({
      where: { organizationId: org.id },
    })
    .catch(() => null);
  const subAccountCount = await prisma.organization
    .count({
      where: { parentOrganizationId: org.id, kind: 'SUB_ACCOUNT' },
    })
    .catch(() => 0);

  // When Stripe is live and the agency has a subscription row, show the
  // live summary instead of the Setup page.
  if (stripeConfigured && sub) {
    const nextRenewal = sub.renewalAt
      ? new Date(sub.renewalAt).toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : null;
    return (
      <div className="p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 text-white shadow-lg">
            <CreditCard className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">Facturation agence</h1>
            <p className="mt-1 text-sm text-ink-600">Votre plan agence et consommation.</p>
          </div>
        </div>
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Plan</p>
            <p className="mt-1 text-2xl font-bold text-ink-900">{sub.plan}</p>
            <p className="mt-1 text-xs text-ink-500">Statut : {sub.status}</p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Sous-comptes</p>
            <p className="mt-1 text-2xl font-bold text-ink-900">
              {subAccountCount} / {sub.subAccountQuota}
            </p>
            <p className="mt-1 text-xs text-ink-500">Quota inclus dans votre plan.</p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
              Renouvellement
            </p>
            <p className="mt-1 text-lg font-semibold text-ink-900">{nextRenewal ?? '—'}</p>
            {sub.cancelledAt ? (
              <p className="mt-1 text-xs text-danger">
                Résilié le {new Date(sub.cancelledAt).toLocaleDateString('fr-FR')}
              </p>
            ) : (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-success">
                <CheckCircle2 className="h-3 w-3" />
                Reconduction automatique
              </p>
            )}
          </div>
        </div>
        <AgencyBillingClient hasSubscription={true} />
      </div>
    );
  }

  // Stripe configured but no AgencySubscription yet — show the plan picker
  // so the agency owner can start their first subscription.
  if (stripeConfigured) {
    return (
      <div className="p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-700 text-white shadow-lg">
            <CreditCard className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink-900">Facturation agence</h1>
            <p className="mt-1 text-sm text-ink-600">
              Choisissez votre plan pour commencer. Essai gratuit 14 jours sur le premier
              abonnement.
            </p>
          </div>
        </div>
        <AgencyBillingClient hasSubscription={false} />
      </div>
    );
  }

  return (
    <SetupPage
      icon={<CreditCard className="h-7 w-7" />}
      gradientFrom="from-amber-400"
      gradientTo="to-amber-700"
      title="Facturation agence"
      tagline="Modèle wholesale : vous facturez vos clients, Syncrolum vous facture un prix de gros par sous-compte. Un seul relevé mensuel."
      providerName="Stripe"
      providerDocsHref="https://stripe.com/docs/billing/subscriptions/overview"
      envVars={[
        {
          key: 'STRIPE_SECRET_KEY',
          present: !!process.env.STRIPE_SECRET_KEY,
          purpose: 'Clé secrète Stripe pour créer les sessions Checkout + lire les subscriptions.',
        },
        {
          key: 'STRIPE_WEBHOOK_SECRET',
          present: !!process.env.STRIPE_WEBHOOK_SECRET,
          purpose:
            "Secret du webhook Stripe pour mettre à jour l'AgencySubscription à chaque événement.",
        },
        {
          key: 'STRIPE_AGENCY_PRICE_STARTER',
          present: !!process.env.STRIPE_AGENCY_PRICE_STARTER,
          purpose: 'Price ID du plan Starter (5 sous-comptes).',
        },
        {
          key: 'STRIPE_AGENCY_PRICE_GROWTH',
          present: !!process.env.STRIPE_AGENCY_PRICE_GROWTH,
          purpose: 'Price ID du plan Growth (20 sous-comptes).',
        },
        {
          key: 'STRIPE_AGENCY_PRICE_UNLIMITED',
          present: !!process.env.STRIPE_AGENCY_PRICE_UNLIMITED,
          purpose: 'Price ID du plan Unlimited (illimité).',
        },
      ]}
      capabilities={[
        {
          title: 'Prix de gros par sous-compte',
          description:
            'Vous payez un tarif réduit par sous-compte. Plus vous en avez, plus vous dégagez de marge sur chaque client que vous facturez vous-même.',
        },
        {
          title: '3 plans agence',
          description:
            'Starter (5 subs), Growth (20 subs), Unlimited. Changement de plan en 1 clic avec proration automatique Stripe.',
        },
        {
          title: 'Portail client Stripe',
          description:
            'Vos clients-agences gèrent leur moyen de paiement + historique de factures depuis Stripe Billing Portal, sans développement.',
        },
        {
          title: 'Quota avec soft-cap',
          description:
            'Dépasser le quota ne bloque pas la création de sous-comptes : vous êtes facturé du surplus en fin de mois (usage-based billing Stripe).',
        },
        {
          title: 'Webhook Stripe idempotent',
          description:
            'Chaque événement (customer.subscription.updated, invoice.paid, etc.) met à jour AgencySubscription de manière idempotente via la clé du webhook.',
        },
        {
          title: 'Trial automatique',
          description:
            '14 jours offerts à la première création du PRIMARY. trialEndsAt tracké dans la table, bloquage à expiration avec rappel email.',
        },
      ]}
    />
  );
}
