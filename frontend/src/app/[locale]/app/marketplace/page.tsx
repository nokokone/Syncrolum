import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import {
  Store,
  CheckCircle2,
  AlertCircle,
  Cloud,
  Mail,
  KeyRound,
  CreditCard,
  Database,
  Shield,
  ExternalLink,
} from 'lucide-react';

type Integration = {
  key: string;
  name: string;
  category: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
  envVars: string[];
  docsHref?: string;
};

// Marketplace shows the Syncrolum platform's own backend integrations with
// a live status badge driven by presence of the matching env vars at render
// time. This is NOT a full third-party extension marketplace - it's a
// transparent inventory of what the self-hosted install can talk to.
const INTEGRATIONS: Integration[] = [
  {
    key: 'cloudinary',
    name: 'Cloudinary',
    category: 'Stockage média',
    summary: 'Upload et CDN pour images, logos, PDF. Transformations à la volée.',
    icon: Cloud,
    envVars: ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'],
    docsHref: 'https://cloudinary.com/documentation',
  },
  {
    key: 'resend',
    name: 'Resend',
    category: 'Email transactionnel',
    summary: 'Envoi des codes de vérification, notifications, campagnes.',
    icon: Mail,
    envVars: ['RESEND_API_KEY'],
    docsHref: 'https://resend.com/docs',
  },
  {
    key: 'upstash',
    name: 'Upstash Redis',
    category: 'Cache & rate limit',
    summary: 'Compteurs de rate-limit, locks distribués, cache temporaire.',
    icon: Database,
    envVars: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    docsHref: 'https://upstash.com/docs/redis',
  },
  {
    key: 'google-oauth',
    name: 'Google Sign-In',
    category: 'Authentification',
    summary: 'Connexion en 1 clic avec un compte Google pour vos utilisateurs.',
    icon: Shield,
    envVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'],
    docsHref: 'https://console.cloud.google.com/',
  },
  {
    key: 'bictorys',
    name: 'Bictorys',
    category: 'Paiements Afrique',
    summary: 'Cartes bancaires + Mobile Money (Orange Money, Wave, MTN) pour UEMOA & CEMAC.',
    icon: CreditCard,
    envVars: ['BICTORYS_API_KEY', 'BICTORYS_WEBHOOK_SECRET'],
    docsHref: 'https://docs.bictorys.com',
  },
  {
    key: 'stripe',
    name: 'Stripe',
    category: 'Paiements internationaux',
    summary: 'Cartes bancaires, Apple Pay, Google Pay et abonnements.',
    icon: CreditCard,
    envVars: ['STRIPE_SECRET_KEY'],
    docsHref: 'https://stripe.com/docs',
  },
  {
    key: 'cron-secret',
    name: 'Jobs planifiés',
    category: 'Automatisation',
    summary: 'Clé partagée pour authentifier les crons (drain outbox, emails, nettoyage).',
    icon: KeyRound,
    envVars: ['CRON_SECRET'],
  },
];

export default async function MarketplacePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  // Read-only snapshot taken server-side; no client bundle leak since this is
  // a server component and we only forward boolean "set"/"not set" state.
  const items = INTEGRATIONS.map((i) => ({
    ...i,
    configured: i.envVars.every((v) => Boolean(process.env[v])),
    missing: i.envVars.filter((v) => !process.env[v]),
  }));
  const configuredCount = items.filter((i) => i.configured).length;

  return (
    <div className="p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-indigo-600 text-white shadow-lg">
          <Store className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Marketplace d'intégrations</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">
            Les services externes que votre installation Syncrolum peut utiliser. Le statut est basé
            sur la présence des variables d'environnement dans Vercel.
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-700">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-brand-900">
            {configuredCount} / {items.length} intégrations actives
          </p>
          <p className="mt-0.5 text-xs text-ink-600">
            Ajoutez vos clés dans Vercel → Settings → Environment Variables pour activer les autres.
          </p>
        </div>
      </div>

      <ul className="mt-7 grid gap-4 md:grid-cols-2">
        {items.map((i) => (
          <li key={i.key} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    i.configured ? 'bg-success/10 text-success' : 'bg-ink-100 text-ink-500'
                  }`}
                >
                  <i.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-ink-900">{i.name}</h3>
                    <StatusBadge configured={i.configured} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-500">{i.category}</p>
                </div>
              </div>
              {i.docsHref && (
                <a
                  href={i.docsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-brand-700"
                  aria-label="Documentation"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>

            <p className="mt-3 text-sm text-ink-700">{i.summary}</p>

            <div className="mt-4 border-t border-ink-200 pt-3">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                Variables requises
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {i.envVars.map((v) => {
                  const present = !i.missing.includes(v);
                  return (
                    <li
                      key={v}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-mono ${
                        present ? 'bg-success/10 text-success' : 'bg-amber-100 text-amber-800'
                      }`}
                      title={present ? 'Présent' : 'Manquant'}
                    >
                      {present ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {v}
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-10 rounded-xl border border-ink-200 bg-ink-50/50 p-5 text-sm text-ink-600">
        <p className="font-semibold text-ink-900">Besoin d'ajouter une intégration ?</p>
        <p className="mt-1">
          Ouvrez votre projet sur Vercel → <strong>Settings</strong> →{' '}
          <strong>Environment Variables</strong>, ajoutez vos clés sur <strong>Production</strong> +{' '}
          <strong>Preview</strong>, puis redéployez.
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ configured }: { configured: boolean }) {
  return configured ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
      <CheckCircle2 className="h-3 w-3" />
      Actif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
      <AlertCircle className="h-3 w-3" />
      Non configuré
    </span>
  );
}
