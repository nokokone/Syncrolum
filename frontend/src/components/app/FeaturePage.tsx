import { Link } from '@/i18n/navigation';
import type { ReactNode } from 'react';
import { ArrowRight, Rocket } from 'lucide-react';

type Feature = { title: string; description: string };

/**
 * A rich marketing-style page for sections not yet fully implemented.
 * Visual quality matches GHL's "modular" apps — shows value proposition,
 * benefits, and a clear CTA to engage or learn more.
 */
export function FeaturePage({
  title,
  tagline,
  icon,
  gradient = 'from-brand-500 to-brand-700',
  features,
  primaryCta,
  secondaryCta,
  statusBadge = 'Bêta — bientôt disponible',
}: {
  title: string;
  tagline: string;
  icon: ReactNode;
  gradient?: string;
  features: Feature[];
  primaryCta?: { label: string; href: string; external?: boolean };
  secondaryCta?: { label: string; href: string };
  statusBadge?: string;
}) {
  return (
    <div className="p-8">
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-8 text-white shadow-xl`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.15),transparent_60%)]" />
        <div className="relative flex items-start gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
            {icon}
          </div>
          <div className="flex-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur">
              <Rocket className="h-3 w-3" />
              {statusBadge}
            </span>
            <h1 className="mt-3 text-3xl font-bold">{title}</h1>
            <p className="mt-2 max-w-2xl text-white/90">{tagline}</p>
            {(primaryCta || secondaryCta) && (
              <div className="mt-5 flex flex-wrap gap-2">
                {primaryCta &&
                  (primaryCta.external ? (
                    <a
                      href={primaryCta.href}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary bg-white text-ink-900 shadow hover:bg-brand-50"
                    >
                      {primaryCta.label}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <Link
                      href={primaryCta.href}
                      className="btn btn-primary bg-white text-ink-900 shadow hover:bg-brand-50"
                    >
                      {primaryCta.label}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ))}
                {secondaryCta && (
                  <Link
                    href={secondaryCta.href}
                    className="btn btn-ghost border border-white/30 text-white hover:bg-white/10"
                  >
                    {secondaryCta.label}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="card p-5">
            <p className="font-semibold text-ink-900">{f.title}</p>
            <p className="mt-2 text-sm text-ink-600">{f.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
