'use client';

import { Check, Sparkles, ArrowRight } from 'lucide-react';

export interface PricingPlan {
  offerId?: string | undefined;
  name: string;
  priceXof: number;
  compareAtXof?: number | undefined;
  badge?: string | undefined;
  highlighted?: boolean | undefined;
  features: string[];
  ctaLabel?: string | undefined;
  checkoutUrl?: string | undefined;
}

export interface PricingCardsBlockProps {
  title?: string | undefined;
  subtitle?: string | undefined;
  plans?: PricingPlan[] | undefined;
}

const DEFAULT_PLANS: PricingPlan[] = [
  {
    offerId: 'plan_starter',
    name: 'Pack Démarrage',
    priceXof: 15000,
    compareAtXof: 30000,
    highlighted: false,
    features: [
      'Accès complet au Plan 48h Débutant',
      'Modèles de scripts de prospection WhatsApp',
      'Support par communauté',
      'Accès mobile 24h/24',
    ],
    ctaLabel: 'Choisir l’Offre Démarrage',
    checkoutUrl: '#checkout',
  },
  {
    offerId: 'plan_leader',
    name: 'Pack Leader Accélérateur',
    priceXof: 35000,
    compareAtXof: 70000,
    badge: 'LE PLUS POPULAIRE',
    highlighted: true,
    features: [
      'Tout le Pack Démarrage',
      'Coach Duplication IA (Assistant 24h/24)',
      'Tunnel de Vente MLM Clé-en-main',
      'Scripts de Closing Téléphonique',
      'Mises à jour prioritaires',
    ],
    ctaLabel: 'Rejoindre le Pack Leader',
    checkoutUrl: '#checkout',
  },
  {
    offerId: 'plan_vip',
    name: 'Mastermind VIP 1-to-1',
    priceXof: 85000,
    compareAtXof: 150000,
    highlighted: false,
    features: [
      'Tout le Pack Leader',
      '2 Sessions Stratégiques 1-to-1 avec un Closer',
      'Audit personnalisé de vos filleuls',
      'Accès direct WhatsApp VIP du formateur',
      'Garantie de résultat 60 jours',
    ],
    ctaLabel: 'Postuler au Club VIP',
    checkoutUrl: '#checkout',
  },
];

export function PricingCardsBlock({
  title = 'Choisissez le pack adapté à vos objectifs',
  subtitle = 'Investissez dans votre liberté financière avec paiement sécurisé par Mobile Money ou Carte.',
  plans = DEFAULT_PLANS,
}: PricingCardsBlockProps) {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">{subtitle}</p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-3 items-stretch">
        {plans.map((plan, idx) => {
          return (
            <div
              key={idx}
              className={`rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all relative ${
                plan.highlighted
                  ? 'bg-slate-900 text-white shadow-2xl ring-4 ring-indigo-600 scale-105 z-10'
                  : 'bg-white text-slate-900 border border-slate-200/90 shadow-sm hover:shadow-md'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 shadow-md flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
                  <span>{plan.badge}</span>
                </div>
              )}

              <div>
                <h3 className="text-lg font-bold">{plan.name}</h3>

                <div className="my-4">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-black">
                      {plan.priceXof.toLocaleString('fr-FR')}
                    </span>
                    <span className="text-xs font-bold text-slate-400 uppercase">F CFA</span>
                  </div>
                  {plan.compareAtXof && (
                    <span className="text-xs text-slate-400 line-through">
                      Valeur normale : {plan.compareAtXof.toLocaleString('fr-FR')} F CFA
                    </span>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200/20 space-y-2.5">
                  {plan.features.map((feat, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className={plan.highlighted ? 'text-slate-200' : 'text-slate-700'}>
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-200/20">
                <a
                  href={plan.checkoutUrl || '#checkout'}
                  className={`w-full py-3.5 px-6 rounded-2xl font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-all ${
                    plan.highlighted
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                  }`}
                >
                  <span>{plan.ctaLabel || 'Valider cette formule'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
