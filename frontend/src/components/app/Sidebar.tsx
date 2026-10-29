'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import {
  LayoutDashboard,
  Rocket,
  Users,
  LineChart,
  CheckSquare,
  CalendarCheck,
  LayoutGrid,
  Megaphone,
  Inbox,
  Zap,
  Globe2,
  BookOpen,
  Star,
  Image as ImageIcon,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  Home,
  Sparkles,
  Target,
  Package,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'crm' | 'engage' | 'build' | 'data';
};

const NAV: NavItem[] = [
  // Main
  { href: '/app/launchpad', label: 'Launchpad', icon: Rocket, group: 'main' },
  { href: '/app/dashboard', label: 'Tableau de bord', icon: LayoutDashboard, group: 'main' },
  { href: '/app/inbox', label: 'Conversations', icon: Inbox, group: 'main' },
  { href: '/app/calendar', label: 'Calendrier', icon: CalendarCheck, group: 'main' },
  // CRM
  { href: '/app/contacts', label: 'Contacts', icon: Users, group: 'crm' },
  { href: '/app/pipeline', label: 'Opportunités', icon: LineChart, group: 'crm' },
  { href: '/app/tasks', label: 'Tâches', icon: CheckSquare, group: 'crm' },
  { href: '/app/properties', label: 'Propriétés', icon: Home, group: 'crm' },
  { href: '/app/payments', label: 'Paiements', icon: CreditCard, group: 'crm' },
  { href: '/app/ai-agents', label: 'Agents IA', icon: Sparkles, group: 'crm' },
  // Engage (marketing & automation)
  { href: '/app/marketing', label: 'Marketing', icon: Target, group: 'engage' },
  { href: '/app/automations', label: 'Automatisations', icon: Zap, group: 'engage' },
  { href: '/app/campaigns', label: 'Campagnes', icon: Megaphone, group: 'engage' },
  { href: '/app/reputation', label: 'Réputation', icon: Star, group: 'engage' },
  // Build
  { href: '/app/sites', label: 'Sites', icon: Globe2, group: 'build' },
  { href: '/app/forms', label: 'Formulaires', icon: LayoutGrid, group: 'build' },
  { href: '/app/memberships', label: 'Memberships', icon: BookOpen, group: 'build' },
  { href: '/app/media', label: 'Média', icon: ImageIcon, group: 'build' },
  // Data & extensions
  { href: '/app/reports', label: 'Rapports', icon: BarChart3, group: 'data' },
  { href: '/app/marketplace', label: 'App Marketplace', icon: Package, group: 'data' },
  { href: '/app/mobile', label: 'App mobile', icon: Smartphone, group: 'data' },
  { href: '/app/success', label: 'Mon succès', icon: TrendingUp, group: 'data' },
  { href: '/app/settings', label: 'Paramètres', icon: Settings, group: 'data' },
];

const GROUP_LABEL: Record<NavItem['group'], string> = {
  main: '',
  crm: 'CRM',
  engage: 'Engagement',
  build: 'Création',
  data: 'Données',
};

export function Sidebar() {
  const t = useTranslations('app.nav');
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/';
    }
  }

  const groups = NAV.reduce<Record<string, NavItem[]>>((acc, item) => {
    (acc[item.group] ||= []).push(item);
    return acc;
  }, {});

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-ink-200 bg-white">
      <div className="border-b border-ink-200 p-5">
        <Link href="/app/dashboard" aria-label="Syncrolum dashboard">
          <Logo />
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        {(['main', 'crm', 'engage', 'build', 'data'] as const).map((group) => (
          <div key={group} className="mb-3">
            {GROUP_LABEL[group] && (
              <p className="mb-1 px-3 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                {GROUP_LABEL[group]}
              </p>
            )}
            <ul className="space-y-0.5">
              {(groups[group] || []).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-800'
                          : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-ink-200 p-3">
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          {t('logout')}
        </button>
      </div>
    </aside>
  );
}
