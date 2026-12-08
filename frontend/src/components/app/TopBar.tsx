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
  User,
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

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur transition-colors">
      {/* 1. Global Search Bar (360px-420px, single search bar in app shell) */}
      <div className="relative flex-1 max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          strokeWidth={1.5}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
          onKeyDown={handleSearch}
          placeholder={t('searchPlaceholder') || 'Rechercher... ⌘K'}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-10 pr-12 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
          ⌘K
        </kbd>

        {/* Global Search Popover with Ask AI Fallback */}
        {isSearchFocused && searchQuery.trim().length > 1 && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl p-2 z-50">
            <button
              type="button"
              onMouseDown={handleAskAiSearch}
              className="w-full p-2.5 rounded-lg bg-teal-50/80 hover:bg-teal-100/80 text-left flex items-center justify-between text-xs text-teal-900 font-semibold transition cursor-pointer"
            >
              <div className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 text-teal-600 shrink-0" strokeWidth={1.5} />
                <span className="truncate">Demander à Ask AI : « {searchQuery.trim()} »</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-teal-600 text-white font-bold shrink-0">
                Action IA
              </span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Right Controls: Phone (Emerald), Ask AI (Teal), Announcements, Notifications (Amber), Locale, User Medallion */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Phone / VoIP WebRTC Dialer Button (Emerald) */}
        <div ref={dialerRef} className="relative">
          <button
            type="button"
            onClick={() => setShowDialer((v) => !v)}
            title="Numéroteur téléphonique / VoIP WebRTC"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs hover:bg-emerald-600 transition hover:scale-105"
          >
            <Phone className="h-4 w-4" strokeWidth={1.5} />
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

        {/* Ask AI Copilote Button (Teal with label + trigger) */}
        <button
          type="button"
          data-ask-ai-trigger
          onClick={() => openDrawer()}
          className="flex h-8 items-center gap-1.5 px-3 rounded-full bg-teal-600 text-white text-xs font-semibold shadow-xs hover:bg-teal-700 transition hover:scale-105"
          title="Ouvrir le copilote Ask AI"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
          <span className="hidden sm:inline font-bold">Ask AI</span>
        </button>

        {/* Announcements / Megaphone */}
        <div ref={announcementsRef} className="relative">
          <button
            type="button"
            onClick={() => setShowAnnouncements((v) => !v)}
            title="Nouveautés & Annonces"
            className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs hover:bg-slate-50 transition hover:scale-105"
          >
            <Megaphone className="h-4 w-4" strokeWidth={1.5} />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-teal-500 ring-2 ring-white" />
          </button>

          {showAnnouncements && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-teal-600" strokeWidth={1.5} />
                  <span className="text-xs font-bold text-slate-900">Nouveautés Syncrolum™</span>
                </div>
                <span className="text-[10px] bg-teal-50 text-teal-700 font-bold px-2 py-0.5 rounded-full">
                  V1.0
                </span>
              </div>
              <div className="mt-3 space-y-2.5 text-xs text-slate-600">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-bold text-slate-900">Paiements Mobile Money & Stripe</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Encaissement direct Wave, Orange Money, MTN MoMo, Moov et Cartes Bancaires en
                    XOF, EUR, USD.
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="font-bold text-slate-900">Duplication & Marketing de Réseau</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Share Funnels 1-clic, arbre Unilevel et retraits sécurisés par code PIN à 4
                    chiffres.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notifications Bell (Amber) */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications((v) => !v)}
            title="Notifications"
            className="relative flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs hover:bg-amber-600 transition hover:scale-105"
          >
            <Bell className="h-4 w-4" strokeWidth={1.5} />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-white" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-900">Notifications</h3>
                <span className="text-[11px] text-teal-700 font-semibold">Système 100% actif</span>
              </div>
              <div className="py-3 flex items-start gap-3">
                <CheckCircle2
                  className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5"
                  strokeWidth={1.5}
                />
                <div className="text-xs text-slate-600">
                  <p className="font-bold text-slate-900">Tous les services sont opérationnels</p>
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
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Ouvrir la boîte de réception
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Locale Switcher (FR / EN / ES / DE / AR) */}
        <div className="hidden sm:block">
          <LocaleSwitcher compact />
        </div>

        {/* User Medallion (#0F766E dark teal with white <User /> silhouette) + Name & Role */}
        <div ref={userMenuRef} className="relative flex items-center">
          <button
            type="button"
            onClick={() => setShowUserMenu((v) => !v)}
            title={userName || 'Mon Compte'}
            className="flex items-center gap-2 p-0.5 rounded-full hover:bg-slate-100 transition group focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F766E] text-white shadow-xs group-hover:scale-105 transition ring-2 ring-[#0F766E]/20 shrink-0">
              <User className="h-4 w-4 text-white" strokeWidth={1.5} />
            </div>
            <div className="hidden lg:flex flex-col text-start ps-1 pe-1">
              <span className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[130px]">
                {userName || 'Administrateur'}
              </span>
              <span className="text-[10px] text-slate-500 font-medium leading-tight">
                Admin Locataire
              </span>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {userName || 'Administrateur'}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  Admin Locataire · Syncrolum™ V1
                </p>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  href="/admin/dashboard"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 transition"
                >
                  <Settings className="h-3.5 w-3.5 text-teal-600" />
                  Espace Admin Locataire
                </Link>
                <Link
                  href="/platform/dashboard"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-slate-500" />
                  Console Super Admin
                </Link>
                <Link
                  href="/app/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  Paramètres Sous-Compte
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
