import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Link } from '@/i18n/navigation';
import {
  Share2,
  Mail,
  Scissors,
  Timer,
  Link2,
  Handshake,
  Palette,
  Target,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export default async function MarketingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const [snippetCount, timerCount, affiliateCount, brandKitCount, triggerLinkCount, campaignCount] =
    await Promise.all([
      prisma.marketingSnippet.count({ where: { organizationId: org.id } }).catch(() => 0),
      prisma.marketingCountdownTimer.count({ where: { organizationId: org.id } }).catch(() => 0),
      prisma.marketingAffiliate.count({ where: { organizationId: org.id } }).catch(() => 0),
      prisma.marketingBrandKit.count({ where: { organizationId: org.id } }).catch(() => 0),
      prisma.triggerLink.count({ where: { organizationId: org.id } }).catch(() => 0),
      prisma.campaign.count({ where: { organizationId: org.id } }).catch(() => 0),
    ]);

  const modules = [
    {
      title: 'Social Planner',
      description:
        'Programmation multi-comptes (Facebook, Instagram, LinkedIn, TikTok), flux RSS et compositeur en direct.',
      icon: Share2,
      href: '/app/marketing/social-planner',
      badge: 'Multi-réseaux',
      stat: 'Planification & Flux RSS',
    },
    {
      title: 'Email Services & Studio',
      description:
        'Studio Email Marketing (drag & drop, code HTML, texte brut) + Fournisseur SMTP & API REST façon Resend.',
      icon: Mail,
      href: '/app/marketing/emails',
      badge: 'Hybride Marketing & SMTP',
      stat: `${campaignCount} campagne${campaignCount > 1 ? 's' : ''}`,
    },
    {
      title: 'Snippets & Extraits',
      description:
        'Extraits réutilisables (Email, SMS, WhatsApp) avec variables dynamiques {{contact.first_name}}.',
      icon: Scissors,
      href: '/app/marketing/snippets',
      badge: 'Shortcode {{snippet:...}}',
      stat: `${snippetCount} extrait${snippetCount > 1 ? 's' : ''}`,
    },
    {
      title: 'Compteurs à Rebours (Countdowns)',
      description:
        'Urgence éthique pour pages de vente et emails. Dates fixes, evergreen relatifs et récurrents.',
      icon: Timer,
      href: '/app/marketing/countdown-timers',
      badge: 'Public API & Iframe',
      stat: `${timerCount} compteur${timerCount > 1 ? 's' : ''}`,
    },
    {
      title: 'Trigger Links (Liens Déclencheurs)',
      description:
        'Liens intelligents avec suivi des clics et déclenchement d’automatisations CRM en temps réel.',
      icon: Link2,
      href: '/app/marketing/trigger-links',
      badge: 'Attribution CRM',
      stat: `${triggerLinkCount} lien${triggerLinkCount > 1 ? 's' : ''}`,
    },
    {
      title: 'Affiliation & Partenaires',
      description:
        'Programme de parrainage avec cookies 30j et paiements Mobile Money Bictorys & Stripe Connect.',
      icon: Handshake,
      href: '/app/marketing/affiliates',
      badge: 'Mobile Money Bictorys',
      stat: `${affiliateCount} affilié${affiliateCount > 1 ? 's' : ''}`,
    },
    {
      title: 'Brand Boards & Voix IA',
      description:
        'Identité visuelle (8 palettes, 10 couleurs, Google Fonts) et voix de marque injectée dans l’IA.',
      icon: Palette,
      href: '/app/marketing/brand-boards',
      badge: 'IA Contextuelle',
      stat: `${brandKitCount > 0 ? 'Kit configuré' : 'À configurer'}`,
    },
    {
      title: 'Ad Manager',
      description:
        'Pilotage unifié Meta Ads et Google Ads avec calcul du Coût Par Lead (CPL) et ROAS CRM.',
      icon: Target,
      href: '/app/marketing/ad-manager',
      badge: 'Meta & Google Ads',
      stat: 'CPL & ROAS unifiés',
    },
    {
      title: 'Studio MJML / HTML Médical',
      description:
        'Éditeur responsive 600px, blocs médicaux pré-conçus (RDV, Facture Wave, Urgences), conformité RFC 8058.',
      icon: Sparkles,
      href: '/app/marketing/email-studio',
      badge: 'Partie 6 · eIDAS Ready',
      stat: 'Desktop, Mobile & Code',
    },
    {
      title: 'Diagnostic DNS & Télémétrie SMTP',
      description:
        'Console SMTP TLS 1.3 en direct, audit SPF/DKIM/DMARC 10/10 et routage IP dédiée Abidjan DC1.',
      icon: Sparkles,
      href: '/app/marketing/dns-diagnostics',
      badge: 'Partie 6 · Haute Délivrabilité',
      stat: 'Audit 10/10 & Logs RFC',
    },
    {
      title: 'Télémétrie Waterfall des Séquences',
      description:
        'Suivi en cascade des conversions et déperditions de vos 6 séquences automatisées multi-canaux.',
      icon: Sparkles,
      href: '/app/marketing/telemetry',
      badge: 'Partie 6 · Waterfall Flow',
      stat: '6 Séquences Analysées',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Bannière de Bienvenue */}
      <div className="bg-gradient-to-r from-teal-700 to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-600/60 text-teal-100 text-xs font-bold backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Marketing Hub Unifié Syncrolum</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Votre écosystème marketing centralisé
          </h1>
          <p className="text-teal-100 text-xs sm:text-sm leading-relaxed">
            Gérez vos réseaux sociaux, concevez vos campagnes d&apos;emails, animez vos partenaires
            affiliés et pilotez vos dépenses publicitaires au même endroit.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <Link
            href="/app/marketing/social-planner"
            className="px-5 py-2.5 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-xs font-bold text-center transition shadow-xs"
          >
            Social Planner
          </Link>
          <Link
            href="/app/marketing/emails"
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold text-center transition shadow-xs border border-teal-500/50"
          >
            Email Studio & SMTP
          </Link>
        </div>
      </div>

      {/* Grille des 8 Sous-Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.title}
              href={m.href}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 group-hover:bg-teal-50 group-hover:text-teal-700 transition">
                    {m.badge}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-700 transition">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-3">
                    {m.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 text-[11px]">{m.stat}</span>
                <span className="text-teal-700 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>Accéder</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
