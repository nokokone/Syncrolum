'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import { OrgSwitcher } from '@/components/app/OrgSwitcher';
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
  Link2,
  Scissors,
  Share2,
  Timer,
  Handshake,
  Target as Target2,
  Palette,
  Wand2,
  Phone,
  Building2,
  Globe,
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
  Archive,
} from 'lucide-react';
import { useState } from 'react';

// Nav items are keyed by i18n label slugs (app.nav.*). The label is
// resolved at render time via useTranslations so the sidebar swaps FR/EN
// without a page reload.
type NavKey =
  | 'launchpad'
  | 'dashboard'
  | 'inbox'
  | 'calendar'
  | 'contacts'
  | 'pipeline'
  | 'tasks'
  | 'properties'
  | 'payments'
  | 'aiAgents'
  | 'marketing'
  | 'automations'
  | 'campaigns'
  | 'reputation'
  | 'triggerLinks'
  | 'snippets'
  | 'socialPlanner'
  | 'countdowns'
  | 'affiliates'
  | 'adManager'
  | 'brandBoard'
  | 'aiStudio'
  | 'phone'
  | 'agency'
  | 'domains'
  | 'agencyBilling'
  | 'sites'
  | 'forms'
  | 'memberships'
  | 'media'
  | 'reports'
  | 'snapshots'
  | 'marketplace'
  | 'mobile'
  | 'success'
  | 'settings';

type NavItem = {
  href: string;
  key: NavKey;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'crm' | 'engage' | 'build' | 'data';
};

const NAV: NavItem[] = [
  { href: '/app/launchpad', key: 'launchpad', icon: Rocket, group: 'main' },
  { href: '/app/dashboard', key: 'dashboard', icon: LayoutDashboard, group: 'main' },
  { href: '/app/inbox', key: 'inbox', icon: Inbox, group: 'main' },
  { href: '/app/calendar', key: 'calendar', icon: CalendarCheck, group: 'main' },
  { href: '/app/contacts', key: 'contacts', icon: Users, group: 'crm' },
  { href: '/app/pipeline', key: 'pipeline', icon: LineChart, group: 'crm' },
  { href: '/app/tasks', key: 'tasks', icon: CheckSquare, group: 'crm' },
  { href: '/app/properties', key: 'properties', icon: Home, group: 'crm' },
  { href: '/app/payments', key: 'payments', icon: CreditCard, group: 'crm' },
  { href: '/app/ai-agents', key: 'aiAgents', icon: Sparkles, group: 'crm' },
  { href: '/app/marketing', key: 'marketing', icon: Target, group: 'engage' },
  { href: '/app/automations', key: 'automations', icon: Zap, group: 'engage' },
  { href: '/app/campaigns', key: 'campaigns', icon: Megaphone, group: 'engage' },
  { href: '/app/trigger-links', key: 'triggerLinks', icon: Link2, group: 'engage' },
  { href: '/app/snippets', key: 'snippets', icon: Scissors, group: 'engage' },
  { href: '/app/social-planner', key: 'socialPlanner', icon: Share2, group: 'engage' },
  { href: '/app/countdowns', key: 'countdowns', icon: Timer, group: 'engage' },
  { href: '/app/affiliates', key: 'affiliates', icon: Handshake, group: 'engage' },
  { href: '/app/ad-manager', key: 'adManager', icon: Target2, group: 'engage' },
  { href: '/app/reputation', key: 'reputation', icon: Star, group: 'engage' },
  { href: '/app/sites', key: 'sites', icon: Globe2, group: 'build' },
  { href: '/app/forms', key: 'forms', icon: LayoutGrid, group: 'build' },
  { href: '/app/memberships', key: 'memberships', icon: BookOpen, group: 'build' },
  { href: '/app/media', key: 'media', icon: ImageIcon, group: 'build' },
  { href: '/app/brand-board', key: 'brandBoard', icon: Palette, group: 'build' },
  { href: '/app/ai-studio', key: 'aiStudio', icon: Wand2, group: 'build' },
  { href: '/app/phone', key: 'phone', icon: Phone, group: 'build' },
  { href: '/app/reports', key: 'reports', icon: BarChart3, group: 'data' },
  { href: '/app/snapshots', key: 'snapshots', icon: Archive, group: 'data' },
  { href: '/app/agency', key: 'agency', icon: Building2, group: 'data' },
  { href: '/app/domains', key: 'domains', icon: Globe, group: 'data' },
  { href: '/app/agency-billing', key: 'agencyBilling', icon: CreditCard, group: 'data' },
  { href: '/app/marketplace', key: 'marketplace', icon: Package, group: 'data' },
  { href: '/app/mobile', key: 'mobile', icon: Smartphone, group: 'data' },
  { href: '/app/success', key: 'success', icon: TrendingUp, group: 'data' },
  { href: '/app/settings', key: 'settings', icon: Settings, group: 'data' },
];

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
      <div className="border-b border-ink-200 p-4">
        <Link href="/app/dashboard" aria-label="Syncrolum dashboard" className="block">
          <Logo />
        </Link>
        <div className="mt-3">
          <OrgSwitcher />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        {(['main', 'crm', 'engage', 'build', 'data'] as const).map((group) => {
          const groupLabel = group === 'main' ? '' : t(`groups.${group}` as 'groups.crm');
          return (
            <div key={group} className="mb-3">
              {groupLabel && (
                <p className="mb-1 px-3 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                  {groupLabel}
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
                        {t(item.key)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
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
