'use client';

import { Link, usePathname } from '@/i18n/navigation';
import {
  Share2,
  Mail,
  FileCode,
  Clock,
  Link as LinkIcon,
  Users,
  Palette,
  Sparkles,
  Megaphone,
  UserCheck,
} from 'lucide-react';

export type MarketingTabId =
  | 'social'
  | 'emails'
  | 'snippets'
  | 'countdowns'
  | 'trigger-links'
  | 'affiliates'
  | 'brand-board'
  | 'loyalty'
  | 'ad-manager'
  | 'prospecting';

interface MarketingTabItem {
  id: MarketingTabId;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  hasSubmenu?: boolean;
  badge?: string;
}

interface MarketingNavProps {
  active?: MarketingTabId;
}

const MARKETING_TABS: MarketingTabItem[] = [
  { id: 'social', label: 'Social Planner', href: '/app/social', icon: Share2 },
  { id: 'emails', label: 'Emails', href: '/app/emails', icon: Mail },
  { id: 'snippets', label: 'Snippets', href: '/app/snippets', icon: FileCode },
  { id: 'countdowns', label: 'Countdown Timers', href: '/app/countdowns', icon: Clock },
  { id: 'trigger-links', label: 'Trigger Links', href: '/app/trigger-links', icon: LinkIcon },
  {
    id: 'affiliates',
    label: 'Affiliate Manager',
    href: '/app/affiliates',
    icon: Users,
    hasSubmenu: true,
  },
  { id: 'brand-board', label: 'Brand Boards', href: '/app/brand-board', icon: Palette },
  { id: 'loyalty', label: 'Loyalty', href: '/app/memberships', icon: Sparkles, badge: 'New' },
  { id: 'ad-manager', label: 'Ad Manager', href: '/app/ad-manager', icon: Megaphone },
  { id: 'prospecting', label: 'Prospecting', href: '/app/contacts', icon: UserCheck },
];

export function MarketingNav({ active }: MarketingNavProps) {
  const pathname = usePathname();

  // Determine active tab if not explicitly passed
  const currentActive =
    active || MARKETING_TABS.find((tab) => pathname?.startsWith(tab.href))?.id || 'social';

  return (
    <div className="bg-white border-b border-slate-200/90 -mt-6 -mx-6 px-6 pt-4 mb-6 sticky top-0 z-40 shadow-xs">
      <div className="flex items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-black text-slate-900 tracking-tight">Marketing</h2>
        </div>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px">
        {MARKETING_TABS.map((tab) => {
          const isActive = currentActive === tab.id;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`relative flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-all border-b-2 ${
                isActive
                  ? 'border-blue-600 text-blue-600 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <span>{tab.label}</span>
              {tab.hasSubmenu && (
                <svg
                  className="w-3 h-3 text-slate-400 inline"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              )}
              {tab.badge && (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800">
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
