'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import {
  Share2,
  Mail,
  Scissors,
  Timer,
  Link2,
  Handshake,
  Palette,
  BarChart3,
  ChevronDown,
} from 'lucide-react';

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export default function MarketingLayout({ children }: MarketingLayoutProps) {
  const pathname = usePathname();
  const [emailsMenuOpen, setEmailsMenuOpen] = useState(false);
  const [affiliatesMenuOpen, setAffiliatesMenuOpen] = useState(false);

  const isActive = (segment: string) => {
    return pathname.includes(`/marketing/${segment}`);
  };

  const isEmailsActive = pathname.includes('/marketing/emails');
  const isAffiliatesActive = pathname.includes('/marketing/affiliates');

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Barre de navigation horizontale unifiée (Style Syncrolum Vert/Teal & Blanc) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-2">
              {/* 1. Social Planner */}
              <Link
                href="/app/marketing/social-planner"
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  isActive('social-planner')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Share2 className="h-3.5 w-3.5 text-teal-600" />
                <span>Social Planner</span>
              </Link>

              {/* 2. Emails (avec Dropdown) */}
              <div
                className="relative"
                onMouseEnter={() => setEmailsMenuOpen(true)}
                onMouseLeave={() => setEmailsMenuOpen(false)}
              >
                <Link
                  href="/app/marketing/emails"
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                    isEmailsActive
                      ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5 text-teal-600" />
                  <span>Emails</span>
                  <ChevronDown className="h-3 w-3 text-slate-400" />
                </Link>

                {emailsMenuOpen && (
                  <div className="absolute left-0 mt-1 w-56 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50 text-xs">
                    <Link
                      href="/app/marketing/emails?tab=campaigns"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Campagnes
                    </Link>
                    <Link
                      href="/app/marketing/emails?tab=templates"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Modèles & Galerie
                    </Link>
                    <Link
                      href="/app/marketing/emails?tab=stats"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Statistiques & Entonnoir
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <Link
                      href="/app/marketing/emails?tab=smtp"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Relais SMTP & Provider
                    </Link>
                    <Link
                      href="/app/marketing/emails?tab=dns"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Domaines DNS
                    </Link>
                    <Link
                      href="/app/marketing/emails?tab=logs"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Logs & Suivi d&apos;envois
                    </Link>
                    <Link
                      href="/app/marketing/emails?tab=api"
                      onClick={() => setEmailsMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      API REST & Webhooks
                    </Link>
                  </div>
                )}
              </div>

              {/* 3. Snippets */}
              <Link
                href="/app/marketing/snippets"
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  isActive('snippets')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Scissors className="h-3.5 w-3.5 text-teal-600" />
                <span>Snippets</span>
              </Link>

              {/* 4. Compteurs */}
              <Link
                href="/app/marketing/countdown-timers"
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  isActive('countdown-timers')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Timer className="h-3.5 w-3.5 text-teal-600" />
                <span>Compteurs</span>
              </Link>

              {/* 5. Trigger Links */}
              <Link
                href="/app/marketing/trigger-links"
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  isActive('trigger-links')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Link2 className="h-3.5 w-3.5 text-teal-600" />
                <span>Trigger Links</span>
              </Link>

              {/* 6. Affiliation (avec Dropdown) */}
              <div
                className="relative"
                onMouseEnter={() => setAffiliatesMenuOpen(true)}
                onMouseLeave={() => setAffiliatesMenuOpen(false)}
              >
                <Link
                  href="/app/marketing/affiliates"
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                    isAffiliatesActive
                      ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Handshake className="h-3.5 w-3.5 text-teal-600" />
                  <span>Affiliation</span>
                  <ChevronDown className="h-3 w-3 text-slate-400" />
                </Link>

                {affiliatesMenuOpen && (
                  <div className="absolute left-0 mt-1 w-52 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50 text-xs">
                    <Link
                      href="/app/marketing/affiliates?view=dashboard"
                      onClick={() => setAffiliatesMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Tableau de bord
                    </Link>
                    <Link
                      href="/app/marketing/affiliates?view=campaigns"
                      onClick={() => setAffiliatesMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Campagnes
                    </Link>
                    <Link
                      href="/app/marketing/affiliates?view=affiliates"
                      onClick={() => setAffiliatesMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Affiliés
                    </Link>
                    <Link
                      href="/app/marketing/affiliates?view=payouts"
                      onClick={() => setAffiliatesMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Paiements
                    </Link>
                    <Link
                      href="/app/marketing/affiliates?view=media"
                      onClick={() => setAffiliatesMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Médias & Bannières
                    </Link>
                    <Link
                      href="/app/marketing/affiliates?view=settings"
                      onClick={() => setAffiliatesMenuOpen(false)}
                      className="block px-4 py-2 font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                    >
                      Paramètres
                    </Link>
                  </div>
                )}
              </div>

              {/* 7. Brand Boards */}
              <Link
                href="/app/marketing/brand-boards"
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  isActive('brand-boards')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Palette className="h-3.5 w-3.5 text-teal-600" />
                <span>Brand Boards</span>
              </Link>

              {/* 8. Ad Manager */}
              <Link
                href="/app/marketing/ad-manager"
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                  isActive('ad-manager')
                    ? 'bg-teal-50 text-teal-700 border border-teal-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 text-teal-600" />
                <span>Ad Manager</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Contenu du sous-module */}
      <main className="w-full">{children}</main>
    </div>
  );
}
