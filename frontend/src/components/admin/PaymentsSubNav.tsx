'use client';

/**
 * PaymentsSubNav — horizontal tab bar relying the 4 /admin/payments/*
 * pages together. Sits at the top of each view (Overview, Webhooks feed,
 * Orders ops, Outbox ops).
 *
 * Charter v2 strict: ivory pill group, active tab in dark panel #0E1512
 * with signature green #1FD67A accent, inactive muted ink.
 */

import { Link } from '@/i18n/navigation';
import { Activity, CreditCard, LayoutGrid, Webhook, Zap } from 'lucide-react';
import { LABEL_CLASSES } from '@/config/syncrolumDesignSystem';

export type PaymentsTabId = 'overview' | 'webhooks' | 'orders' | 'outbox' | 'breaker';

interface Tab {
  id: PaymentsTabId;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const TABS: readonly Tab[] = [
  { id: 'overview', label: 'Vue d’ensemble', href: '/admin/payments/overview', icon: LayoutGrid },
  { id: 'webhooks', label: 'Webhooks', href: '/admin/payments/webhooks', icon: Webhook },
  { id: 'orders', label: 'Commandes', href: '/admin/payments/orders', icon: CreditCard },
  { id: 'outbox', label: 'Outbox', href: '/admin/payments/outbox', icon: Activity },
  { id: 'breaker', label: 'Breaker', href: '/admin/payments/breaker', icon: Zap },
];

export function PaymentsSubNav({ current }: { current: PaymentsTabId }): React.JSX.Element {
  return (
    <nav aria-label="Sections paiements" className="mb-5">
      <div className={`${LABEL_CLASSES.eyebrow} mb-2`}>Ops paiements</div>
      <div
        role="tablist"
        className="inline-flex flex-wrap gap-1 rounded-[14px] border border-[#E3DDD2] bg-white p-1 shadow-[0_1px_2px_rgba(14,21,18,0.04)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === current;
          const base =
            'inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12px] font-semibold transition';
          const activeCls = 'bg-[#0E1512] text-[#F4F1EA]';
          const inactiveCls = 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]';
          return (
            <Link
              key={tab.id}
              href={tab.href}
              role="tab"
              aria-selected={active}
              aria-current={active ? 'page' : undefined}
              className={`${base} ${active ? activeCls : inactiveCls}`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${active ? 'text-[#1FD67A]' : 'text-[#9AA6A0]'}`}
                aria-hidden
              />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
