'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import { OrgSwitcher } from '@/components/app/OrgSwitcher';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  Rocket,
  LayoutDashboard,
  MessageSquare,
  CalendarCheck,
  Users,
  LineChart,
  CreditCard,
  Sparkles,
  Wand2,
  Target,
  Zap,
  Share2,
  Globe2,
  GraduationCap,
  Image as ImageIcon,
  Star,
  BarChart3,
  Smartphone,
  BookOpen,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Plus,
  UserPlus,
  Calendar,
  Activity,
  Stethoscope,
  Receipt,
} from 'lucide-react';

export function Sidebar() {
  const t = useTranslations('app.nav');
  const pathname = usePathname();
  const router = useRouter();
  const { isHealthcare } = useWorkspace();

  const [loggingOut, setLoggingOut] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const quickActionRef = useRef<HTMLDivElement | null>(null);

  // Raccourci clavier ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // Ouvre le drawer Ask AI ou focus sur la recherche
        const askAiBtn = document.querySelector(
          '[data-ask-ai-trigger]',
        ) as HTMLButtonElement | null;
        if (askAiBtn) {
          askAiBtn.click();
        } else {
          router.push('/app/ask-ai');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  // Fermeture du menu d'action rapide au clic extérieur
  useEffect(() => {
    if (!quickActionOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!quickActionRef.current?.contains(e.target as Node)) {
        setQuickActionOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [quickActionOpen]);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/';
    }
  }

  // Section 1 — Navigation Principale (7 entrées dans cet ordre exact)
  const SECTION_1 = [
    { href: '/app/launchpad', label: t('launchpad'), icon: Rocket },
    { href: '/app/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    {
      href: '/app/conversations',
      label: t('conversations'),
      icon: MessageSquare,
      altMatches: ['/app/inbox'],
    },
    {
      href: '/app/calendars',
      label: t('calendars'),
      icon: CalendarCheck,
      altMatches: ['/app/calendar'],
    },
    { href: '/app/contacts', label: t('contacts'), icon: Users },
    {
      href: '/app/opportunities',
      label: t('opportunities'),
      icon: LineChart,
      altMatches: ['/app/pipeline'],
    },
    { href: '/app/payments', label: t('payments'), icon: CreditCard },
  ];

  // Section 2 — Croissance, IA & Suite Complète (11 entrées dans cet ordre exact)
  const SECTION_2 = [
    { href: '/app/ai-agents', label: t('aiAgents'), icon: Sparkles },
    { href: '/app/ai-studio', label: t('aiStudio'), icon: Wand2 },
    { href: '/app/marketing', label: t('marketing'), icon: Target },
    { href: '/app/automations', label: t('automations'), icon: Zap },
    {
      href: '/app/network-marketing',
      label: t('networkMarketing'),
      icon: Share2,
      altMatches: ['/app/duplication'],
    },
    { href: '/app/sites', label: t('sites'), icon: Globe2 },
    { href: '/app/memberships', label: t('memberships'), icon: GraduationCap },
    { href: '/app/media', label: t('mediaStorage'), icon: ImageIcon },
    { href: '/app/reputation', label: t('reputation'), icon: Star },
    {
      href: '/app/reporting',
      label: t('reporting'),
      icon: BarChart3,
      altMatches: ['/app/reports'],
    },
    {
      href: '/app/mobile-app',
      label: t('mobileApp'),
      icon: Smartphone,
      altMatches: ['/app/mobile'],
    },
    { href: '/app/support', label: t('supportLibrary'), icon: BookOpen },
  ];

  const isItemActive = (href: string, altMatches?: string[]) => {
    if (pathname === href || pathname.startsWith(`${href}/`)) return true;
    if (altMatches) {
      return altMatches.some((alt) => pathname === alt || pathname.startsWith(`${alt}/`));
    }
    return false;
  };

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 z-30 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Bouton Circulaire pour Replier / Déplier la Barre Latérale (Positionné sur la bordure droite) */}
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Déplier le menu latéral' : 'Replier le menu latéral'}
        className="absolute -right-3.5 top-1/2 z-40 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-teal-300 bg-teal-600 text-white shadow-md transition hover:bg-teal-700 hover:scale-105"
      >
        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>

      {/* En-tête : Logo Syncrolum + Sélecteur d'Organisation */}
      <div className="border-b border-slate-200 p-4">
        <Link href="/app/dashboard" aria-label="Syncrolum dashboard" className="block">
          <div className="flex items-center gap-2">
            <Logo />
          </div>
        </Link>
        {!isCollapsed && (
          <div className="mt-3">
            <OrgSwitcher />
          </div>
        )}
      </div>

      {/* Actions Rapides */}
      {!isCollapsed && (
        <div className="border-b border-slate-200 px-3.5 py-2.5 bg-slate-50/50 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Actions Rapides
          </span>
          <div ref={quickActionRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickActionOpen(!quickActionOpen)}
              title="Action Rapide"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-white shadow-xs hover:bg-teal-700 transition hover:scale-105"
            >
              <Zap className="h-3.5 w-3.5" />
            </button>

            {/* Popover d'Actions Rapides */}
            {quickActionOpen && (
              <div className="absolute left-0 top-9 z-50 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Création Rapide
                </div>
                <Link
                  href="/app/contacts"
                  onClick={() => setQuickActionOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900 transition"
                >
                  <UserPlus className="h-3.5 w-3.5 text-teal-600" />
                  Nouveau contact
                </Link>
                <Link
                  href="/app/opportunities"
                  onClick={() => setQuickActionOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900 transition"
                >
                  <Plus className="h-3.5 w-3.5 text-teal-600" />
                  Nouvelle opportunité
                </Link>
                <Link
                  href="/app/calendars"
                  onClick={() => setQuickActionOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900 transition"
                >
                  <Calendar className="h-3.5 w-3.5 text-teal-600" />
                  Nouveau rendez-vous
                </Link>
                <Link
                  href="/app/conversations"
                  onClick={() => setQuickActionOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900 transition"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-teal-600" />
                  Envoyer un message
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigation Centrale avec Défilement Doux */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {/* Section 1 : Navigation Principale (Pilotage & CRM) */}
        <div>
          {!isCollapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Pilotage & CRM
            </p>
          )}
          <ul className="space-y-1">
            {SECTION_1.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href, item.altMatches);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? 'text-teal-600' : 'text-slate-500'}`}
                    />
                    {!isCollapsed && (
                      <span className="flex flex-1 items-center justify-between min-w-0">
                        <span className="truncate">{item.label}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Séparateur Horizontal Subtil */}
        <div className="border-t border-slate-200 my-2" />

        {/* Section 2 : Croissance, IA & Suite Complète */}
        <div>
          {!isCollapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Croissance & IA
            </p>
          )}
          <ul className="space-y-1">
            {SECTION_2.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href, item.altMatches);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? 'text-teal-600' : 'text-slate-500'}`}
                    />
                    {!isCollapsed && (
                      <span className="flex flex-1 items-center justify-between min-w-0">
                        <span className="truncate">{item.label}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Section 3 : Santé & Clinique (Uniquement activée pour le secteur Santé) */}
        {isHealthcare && (
          <>
            <div className="border-t border-slate-200 my-2" />
            <div>
              {!isCollapsed && (
                <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Santé & Clinique
                </p>
              )}
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/app/clinical/pipeline"
                    title={isCollapsed ? 'Pipeline Soins' : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      pathname.startsWith('/app/clinical/pipeline')
                        ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Activity className="h-4 w-4 shrink-0 text-teal-600" />
                    {!isCollapsed && <span className="truncate">Pipeline Soins</span>}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/app/clinical/consultation"
                    title={isCollapsed ? 'Cockpit Consultation' : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      pathname.startsWith('/app/clinical/consultation')
                        ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Stethoscope className="h-4 w-4 shrink-0 text-teal-600" />
                    {!isCollapsed && <span className="truncate">Cockpit Consultation</span>}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/app/clinical/cash-closure"
                    title={isCollapsed ? 'Arrêté de Caisse' : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      pathname.startsWith('/app/clinical/cash-closure')
                        ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Receipt className="h-4 w-4 shrink-0 text-teal-600" />
                    {!isCollapsed && <span className="truncate">Arrêté de Caisse</span>}
                  </Link>
                </li>
              </ul>
            </div>
          </>
        )}
      </nav>

      {/* Pied de la Sidebar : Paramètres Ancrés Tout en Bas + Déconnexion */}
      <div className="border-t border-slate-200 p-2.5 space-y-1 bg-white">
        <Link
          href="/app/settings"
          title={isCollapsed ? t('settings') : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
            pathname.startsWith('/app/settings')
              ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          } ${isCollapsed ? 'justify-center px-2' : ''}`}
        >
          <Settings className="h-4 w-4 shrink-0 text-slate-500" />
          {!isCollapsed && <span className="truncate">{t('settings')}</span>}
        </Link>

        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          title={isCollapsed ? t('logout') : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60 ${
            isCollapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span className="truncate">{t('logout')}</span>}
        </button>
      </div>
    </aside>
  );
}
