'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter, Link } from '@/i18n/navigation';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import { Bell, Search, CheckCircle2, MessageSquare, Sparkles } from 'lucide-react';
import { useAskAi } from '@/contexts/AskAiContext';

export function TopBar({ userName }: { userName?: string | null }) {
  const t = useTranslations('app');
  const router = useRouter();
  const { openDrawer } = useAskAi();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  function handleSearch(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setIsSearchFocused(false);
      router.push(`/app/contacts?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  }

  function handleAskAiSearch() {
    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      setSearchQuery('');
      setIsSearchFocused(false);
      openDrawer(q);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-ink-200 bg-white/90 px-6 backdrop-blur">
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
          onKeyDown={handleSearch}
          placeholder={t('searchPlaceholder')}
          className="w-full rounded-xl border border-ink-200 bg-white py-2 pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-400 placeholder:opacity-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
        />

        {/* Global Search Popover with Ask AI Fallback */}
        {isSearchFocused && searchQuery.trim().length > 1 && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl border border-ink-200 shadow-lg p-2 z-50">
            <button
              type="button"
              onMouseDown={handleAskAiSearch}
              className="w-full p-2.5 rounded-lg bg-blue-50/70 hover:bg-blue-100 text-left flex items-center justify-between text-xs text-blue-900 font-semibold transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">Demander à Ask AI : « {searchQuery.trim()} »</span>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-600 text-white font-bold shrink-0">
                Action IA
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Ask AI Copilot Button (Point d'Entrée 1) */}
        <button
          type="button"
          onClick={() => openDrawer()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          title="Ouvrir Ask AI Copilote"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ask AI</span>
        </button>

        <LocaleSwitcher compact />

        {/* Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="rounded-lg p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>

          {showNotifications && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-ink-200 bg-white p-4 shadow-lg z-50">
                <div className="flex items-center justify-between pb-3 border-b border-ink-100">
                  <h3 className="text-sm font-semibold text-ink-900">Notifications</h3>
                  <span className="text-xs text-ink-400">Système opérationnel</span>
                </div>
                <div className="py-3 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="text-xs text-ink-600">
                    <p className="font-medium text-ink-900">Tout fonctionne normalement</p>
                    <p className="mt-0.5">
                      Vos agents IA, passerelles de paiement et automations sont actifs.
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-ink-100">
                  <Link
                    href="/app/inbox"
                    onClick={() => setShowNotifications(false)}
                    className="flex items-center justify-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 py-1"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Consulter la boîte de réception
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-xs font-semibold text-white">
          {(userName?.[0] || 'U').toUpperCase()}
        </div>
      </div>
    </header>
  );
}
