// Shared layout for provider-gated features (Twilio, AI, Ads, Agency mode).
// Shows the current activation state (based on env-var presence), explains
// what's required to activate, and lists the capabilities users get once it's on.

import type { ReactNode } from 'react';
import { CheckCircle2, AlertCircle, ArrowRight, ExternalLink } from 'lucide-react';

export type EnvVarReq = {
  key: string;
  present: boolean;
  purpose: string;
};

export type Capability = {
  title: string;
  description: string;
};

export type SetupPageProps = {
  icon: ReactNode;
  gradientFrom: string;
  gradientTo: string;
  title: string;
  tagline: string;
  envVars: EnvVarReq[];
  capabilities: Capability[];
  providerDocsHref?: string;
  providerName?: string;
};

export function SetupPage({
  icon,
  gradientFrom,
  gradientTo,
  title,
  tagline,
  envVars,
  capabilities,
  providerDocsHref,
  providerName,
}: SetupPageProps) {
  const configured = envVars.length > 0 && envVars.every((v) => v.present);
  const missing = envVars.filter((v) => !v.present);

  return (
    <div className="p-8">
      <div className="flex items-start gap-4">
        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradientFrom} ${gradientTo} text-white shadow-lg`}
        >
          {icon}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">{tagline}</p>
        </div>
      </div>

      <div
        className={`mt-6 flex items-start gap-3 rounded-xl border p-4 ${
          configured ? 'border-success/40 bg-success/5' : 'border-amber-200 bg-amber-50'
        }`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
            configured ? 'bg-success/20 text-success' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {configured ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-ink-900">
            {configured ? 'Intégration active' : 'Activation en attente'}
          </p>
          <p className="mt-0.5 text-sm text-ink-700">
            {configured
              ? `${providerName ?? 'Le fournisseur'} est configuré. Les fonctionnalités ci-dessous sont disponibles dans Syncrolum.`
              : `${missing.length} variable${missing.length > 1 ? 's' : ''} d'environnement manquante${missing.length > 1 ? 's' : ''} dans Vercel.`}
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-5">
        <section className="card p-6 lg:col-span-3">
          <h2 className="text-lg font-semibold text-ink-900">Ce que vous obtenez</h2>
          <ul className="mt-4 space-y-3">
            {capabilities.map((c, i) => (
              <li key={i} className="flex gap-3">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-900">{c.title}</p>
                  <p className="mt-0.5 text-sm text-ink-600">{c.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-ink-900">Variables requises</h2>
          <ul className="mt-4 space-y-2.5">
            {envVars.map((v) => (
              <li key={v.key} className="rounded-lg border border-ink-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <code className="truncate text-xs font-semibold text-ink-900">{v.key}</code>
                  {v.present ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                      <CheckCircle2 className="h-3 w-3" />
                      Présent
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                      <AlertCircle className="h-3 w-3" />
                      Manquant
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-600">{v.purpose}</p>
              </li>
            ))}
          </ul>
          {!configured && (
            <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50 p-3 text-xs text-ink-700">
              <p className="font-semibold text-brand-900">Comment activer</p>
              <ol className="mt-1.5 ml-4 list-decimal space-y-0.5">
                <li>Ouvrez Vercel → Settings → Environment Variables</li>
                <li>Ajoutez chaque clé manquante (Production + Preview)</li>
                <li>Redéployez l'application</li>
                <li>Rechargez cette page</li>
              </ol>
            </div>
          )}
          {providerDocsHref && (
            <a
              href={providerDocsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
            >
              Documentation {providerName}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </section>
      </div>

      <div className="mt-10 rounded-xl border border-ink-200 bg-ink-50/50 p-5 text-sm text-ink-600">
        <p className="font-semibold text-ink-900">
          <ArrowRight className="mr-1 inline h-4 w-4 align-text-bottom" />
          Statut global des intégrations
        </p>
        <p className="mt-1">
          Retrouvez l'état de toutes vos clés dans{' '}
          <a href="/app/marketplace" className="font-medium text-brand-700 hover:underline">
            Marketplace
          </a>
          .
        </p>
      </div>
    </div>
  );
}
