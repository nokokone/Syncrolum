'use client';

import { Star, ShieldCheck } from 'lucide-react';

export interface SocialProofItem {
  name: string;
  role?: string;
  avatarUrl?: string;
  rating?: number;
  text: string;
}

export interface SocialProofBlockProps {
  title?: string | undefined;
  subtitle?: string | undefined;
  layout?: 'GRID' | 'CAROUSEL' | undefined;
  items?: SocialProofItem[] | undefined;
  showPaymentBadges?: boolean | undefined;
}

const DEFAULT_ITEMS: SocialProofItem[] = [
  {
    name: 'Aminata Traoré',
    role: 'Leader Saphir · Abidjan',
    rating: 5,
    text: 'En appliquant le script de closing fourni, j’ai recruté 14 nouveaux filleuls en 10 jours sans jamais courir après mes proches. Le Plan 48h est redoutable !',
  },
  {
    name: 'Kouamé N’Guessan',
    role: 'Top Recruteur · Bouaké',
    rating: 5,
    text: 'L’intégration Mobile Money (Wave et Orange) a tout changé : mes prospects paient immédiatement sans bloquer sur la carte bancaire. Taux de conversion x3.',
  },
  {
    name: 'Mamadou Diallo',
    role: 'Manager Équipe · Dakar',
    rating: 5,
    text: 'L’Agent IA de formation prend le relais 24h/24 pour guider mon équipe. C’est la première fois que mes filleuls dupliquent sans que je doive répéter 50 fois.',
  },
];

export function SocialProofBlock({
  title = 'Rejoignez plus de 1 200 leaders à succès',
  subtitle = 'Découvrez comment ils ont transformé leur prospection et automatisé leur duplication.',
  layout: _layout = 'GRID',
  items = DEFAULT_ITEMS,
  showPaymentBadges = true,
}: SocialProofBlockProps) {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">{subtitle}</p>
        )}
      </div>

      {/* Testimonials Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-1 mb-3 text-amber-400">
                {Array.from({ length: item.rating ?? 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                &ldquo;{item.text}&rdquo;
              </p>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-extrabold flex items-center justify-center text-xs shrink-0">
                {item.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                {item.role && <p className="text-[11px] text-slate-500 font-medium">{item.role}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* West African Payment Reassurance Badges */}
      {showPaymentBadges && (
        <div className="rounded-3xl bg-slate-50 border border-slate-200/80 p-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Moyens de paiement acceptés en Afrique de l&apos;Ouest & International</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <span className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-sky-600 shadow-sm">
              Wave 🌊
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-orange-600 shadow-sm">
              Orange Money 🍊
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-amber-600 shadow-sm">
              MTN MoMo 🟡
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-blue-600 shadow-sm">
              Moov Money 🔵
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-indigo-700 shadow-sm">
              Visa / Mastercard 💳
            </span>
          </div>

          <p className="text-[11px] text-slate-400">
            Transactions sécurisées et instantanées par Bictorys & Stripe · Cryptage SSL 256-bit
          </p>
        </div>
      )}
    </div>
  );
}
