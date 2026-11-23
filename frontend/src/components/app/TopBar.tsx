'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter, Link } from '@/i18n/navigation';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import {
  Bell,
  Search,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Phone,
  Megaphone,
  Settings,
  LogOut,
  X,
  PhoneCall,
} from 'lucide-react';
import { useAskAi } from '@/contexts/AskAiContext';

export function TopBar({ userName }: { userName?: string | null }) {
  const t = useTranslations('app');
  const router = useRouter();
  const { openDrawer } = useAskAi();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAnnouncements, setShowAnnouncements] = useState(false);
  const [showDialer, setShowDialer] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');

  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const announcementsRef = useRef<HTMLDivElement | null>(null);
  const dialerRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  // Close popovers on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (announcementsRef.current && !announcementsRef.current.contains(target)) {
        setShowAnnouncements(false);
      }
      if (dialerRef.current && !dialerRef.current.contains(target)) {
        setShowDialer(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/';
    }
  }

  const initials = userName
    ? userName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('')
    : 'AH';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur transition-colors">
      {/* Search Input Bar */}
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
          onKeyDown={handleSearch}
          placeholder={t('searchPlaceholder')}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
        />

        {/* Global Search Popover with Ask AI Fallback */}
        {isSearchFocused && searchQuery.trim().length > 1 && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl p-2 z-50">
            <button
              type="button"
              onMouseDown={handleAskAiSearch}
              className="w-full p-2.5 rounded-lg bg-teal-50/80 hover:bg-teal-100/80 text-left flex items-center justify-between text-xs text-teal-900 font-semibold transition cursor-pointer"
            >
              <div className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                <span className="truncate">Demander à Ask AI : « {searchQuery.trim()} »</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-teal-600 text-white font-bold shrink-0">
                Action IA
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Right Controls: Dialer, Ask AI, Announcements, Notifications, Locale, User Avatar */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* 1. Phone / Dialer Button (GoHighLevel style green pill) */}
        <div ref={dialerRef} className="relative">
          <button
            type="button"
            onClick={() => setShowDialer((v) => !v)}
            title="Numéroteur téléphonique / VoIP"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs hover:bg-emerald-600 transition hover:scale-105"
          >
            <Phone className="h-4 w-4" />
          </button>

          {showDialer && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <PhoneCall className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900">Numéroteur Syncrolum</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDialer(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Number Display */}
              <div className="my-3">
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+221 77 000 00 00"
                  className="w-full text-center text-lg font-mono font-bold tracking-wider py-2 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-emerald-500"
                />
              </div>

              {/* Keypad */}
              <div className="grid grid-cols-3 gap-2 my-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => setPhoneNumber((p) => p + digit)}
                    className="h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-800 text-sm shadow-2xs active:scale-95 transition"
                  >
                    {digit}
                  </button>
                ))}
              </div>

              {/* Action Call Button */}
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (phoneNumber) {
                      window.location.href = `tel:${phoneNumber}`;
                    }
                  }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-600 transition"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Appeler</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneNumber('')}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                >
                  Effacer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2. Ask AI Stars Button */}
        <button
          type="button"
          onClick={() => openDrawer()}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-white shadow-xs hover:bg-teal-700 transition hover:scale-105"
          title="Ask AI Copilote"
        >
          <Sparkles className="h-4 w-4" />
        </button>

        {/* 3. Announcements / Megaphone with Orange Dot */}
        <div ref={announcementsRef} className="relative">
          <button
            type="button"
            onClick={() => setShowAnnouncements((v) => !v)}
            title="Nouveautés & Annonces"
            className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs hover:bg-slate-50 transition hover:scale-105"
          >
            <Megaphone className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
          </button>

          {showAnnouncements && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-900">Nouveautés Syncrolum</span>
                </div>
                <span className="text-[10px] bg-teal-50 text-teal-700 font-bold px-2 py-0.5 rounded-full">
                  v2.4
                </span>
              </div>
              <div className="mt-3 space-y-2.5 text-xs text-slate-600">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-bold text-slate-900">Module Paiements Mobile Money</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Bictorys & SasPay (Wave, Orange Money, MTN MoMo) maintenant intégrés avec devises
                    XOF, EUR, USD.
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-bold text-slate-900">Tableau de bord exécutif</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Indicateurs en temps réel du pipeline commercial et entonnoir de conversion.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Notifications Bell (GoHighLevel style amber button) */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications((v) => !v)}
            title="Notifications"
            className="relative flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs hover:bg-amber-600 transition hover:scale-105"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-900">Notifications</h3>
                <span className="text-[11px] text-teal-700 font-semibold">Système opérationnel</span>
              </div>
              <div className="py-3 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600">
                  <p className="font-bold text-slate-900">Tous les services sont actifs</p>
                  <p className="mt-0.5 text-slate-500">
                    Agents IA, passerelles de paiement, calendrier et automations fonctionnent
                    normalement.
                  </p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <Link
                  href="/app/conversations"
                  onClick={() => setShowNotifications(false)}
                  className="flex items-center justify-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800 py-1"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ouvrir la boîte de réception
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Locale Switcher */}
        <div className="hidden sm:block">
          <LocaleSwitcher compact />
        </div>

        {/* 5. User Avatar Pill with Menu (Initials AH style) */}
        <div ref={userMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setShowUserMenu((v) => !v)}
            title={userName || 'Mon Compte'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-800 text-white font-bold text-xs shadow-xs hover:bg-teal-900 transition hover:scale-105 ring-2 ring-teal-600/20"
          >
            {initials}
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {userName || 'Utilisateur'}
                </p>
                <p className="text-[10px] text-slate-400 truncate">Compte administrateur</p>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  href="/superadmin/ai-studio"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  SuperAdmin AI Studio
                </Link>
                <Link
                  href="/app/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Paramètres
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Déconnexion
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
