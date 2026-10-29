'use client';

import { useTranslations } from 'next-intl';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import { Bell, Search } from 'lucide-react';

export function TopBar({ userName }: { userName?: string | null }) {
  const t = useTranslations('app');
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-ink-200 bg-white/90 px-6 backdrop-blur">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="search"
          placeholder={t('contacts.search')}
          className="input pl-9"
        />
      </div>
      <div className="flex items-center gap-3">
        <LocaleSwitcher compact />
        <button
          type="button"
          className="rounded-lg p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-xs font-semibold text-white">
          {(userName?.[0] || 'U').toUpperCase()}
        </div>
      </div>
    </header>
  );
}
