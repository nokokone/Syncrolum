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
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      {/* Barre de navigation horizontale unifiée (Style Syncrolum Ivoire & Vert Signature - Format Contacts "Super") */}
      <header className="sticky top-0 z-30 border-b border-[#E3DDD2] bg-white shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-12 relative">
            <div className="flex items-center gap-1 sm:gap-2 flex-wrap lg:flex-nowrap relative overflow-visible">
              {/* 1. Social Planner */}
              <Link
                href="/app/marketing/social-planner"
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive('social-planner')
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Share2
                  className={`h-3.5 w-3.5 ${isActive('social-planner') ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                />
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
                  onClick={() => setEmailsMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                    isEmailsActive
                      ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                      : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                  }`}
                >
                  <Mail
                    className={`h-3.5 w-3.5 ${isEmailsActive ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                  />
                  <span>Emails</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${emailsMenuOpen ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'}`}
                  />
                </Link>

                {emailsMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setEmailsMenuOpen(false)} />
                    <div className="absolute left-0 top-full mt-1 w-64 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3.5 py-1 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                        Campagnes & Envois
                      </div>
                      <Link
                        href="/app/marketing/emails?tab=campaigns"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Campagnes
                      </Link>
                      <Link
                        href="/app/marketing/emails?tab=templates"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Modèles & Galerie
                      </Link>
                      <Link
                        href="/app/marketing/emails?tab=stats"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Statistiques & Entonnoir
                      </Link>
                      <div className="my-1 border-t border-[#E3DDD2]/60" />
                      <div className="px-3.5 py-1 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider mb-1">
                        Configuration Technique
                      </div>
                      <Link
                        href="/app/marketing/emails?tab=smtp"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Relais SMTP & Provider
                      </Link>
                      <Link
                        href="/app/marketing/emails?tab=dns"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Domaines DNS
                      </Link>
                      <Link
                        href="/app/marketing/emails?tab=logs"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Logs & Suivi d&apos;envois
                      </Link>
                      <Link
                        href="/app/marketing/emails?tab=api"
                        onClick={() => setEmailsMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        API REST & Webhooks
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* 3. Snippets */}
              <Link
                href="/app/marketing/snippets"
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive('snippets')
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Scissors
                  className={`h-3.5 w-3.5 ${isActive('snippets') ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                />
                <span>Snippets</span>
              </Link>

              {/* 4. Compteurs */}
              <Link
                href="/app/marketing/countdown-timers"
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive('countdown-timers')
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Timer
                  className={`h-3.5 w-3.5 ${isActive('countdown-timers') ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                />
                <span>Compteurs</span>
              </Link>

              {/* 5. Trigger Links */}
              <Link
                href="/app/marketing/trigger-links"
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive('trigger-links')
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Link2
                  className={`h-3.5 w-3.5 ${isActive('trigger-links') ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                />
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
                  onClick={() => setAffiliatesMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                    isAffiliatesActive
                      ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                      : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                  }`}
                >
                  <Handshake
                    className={`h-3.5 w-3.5 ${isAffiliatesActive ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                  />
                  <span>Affiliation</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${affiliatesMenuOpen ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'}`}
                  />
                </Link>

                {affiliatesMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAffiliatesMenuOpen(false)}
                    />
                    <div className="absolute left-0 top-full mt-1 w-60 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3.5 py-1 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                        Programme Partenaires
                      </div>
                      <Link
                        href="/app/marketing/affiliates?view=dashboard"
                        onClick={() => setAffiliatesMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Tableau de bord
                      </Link>
                      <Link
                        href="/app/marketing/affiliates?view=campaigns"
                        onClick={() => setAffiliatesMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Campagnes
                      </Link>
                      <Link
                        href="/app/marketing/affiliates?view=affiliates"
                        onClick={() => setAffiliatesMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Affiliés
                      </Link>
                      <Link
                        href="/app/marketing/affiliates?view=payouts"
                        onClick={() => setAffiliatesMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Paiements
                      </Link>
                      <Link
                        href="/app/marketing/affiliates?view=media"
                        onClick={() => setAffiliatesMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Médias & Bannières
                      </Link>
                      <Link
                        href="/app/marketing/affiliates?view=settings"
                        onClick={() => setAffiliatesMenuOpen(false)}
                        className="block px-4 py-2 font-medium text-[#0E1512] hover:bg-[#FAF8F4]"
                      >
                        Paramètres
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* 7. Brand Boards */}
              <Link
                href="/app/marketing/brand-boards"
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive('brand-boards')
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Palette
                  className={`h-3.5 w-3.5 ${isActive('brand-boards') ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                />
                <span>Brand Boards</span>
              </Link>

              {/* 8. Ad Manager */}
              <Link
                href="/app/marketing/ad-manager"
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive('ad-manager')
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <BarChart3
                  className={`h-3.5 w-3.5 ${isActive('ad-manager') ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                />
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
