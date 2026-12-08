/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState, useRef, useEffect, useTransition } from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { Globe, ChevronDown, Check } from 'lucide-react';

const LANGUAGE_LABELS: Record<string, { label: string; native: string; dir: 'ltr' | 'rtl' }> = {
  fr: { label: 'Français', native: 'Français', dir: 'ltr' },
  en: { label: 'English', native: 'English', dir: 'ltr' },
  es: { label: 'Español', native: 'Español', dir: 'ltr' },
  de: { label: 'Deutsch', native: 'Deutsch', dir: 'ltr' },
  ar: { label: 'Arabe', native: 'العربية', dir: 'rtl' },
};

export function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  let locale = 'fr';
  try {
    locale = useLocale();
  } catch {
    /* isolated test fallback */
  }

  let router: any = null;
  let pathname = '';
  try {
    router = useRouter();
    pathname = usePathname();
  } catch {
    /* isolated test fallback */
  }
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync document dir attribute with active locale
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const activeDir = LANGUAGE_LABELS[locale]?.dir || 'ltr';
      document.documentElement.dir = activeDir;
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const change = (next: string) => {
    if (next === locale) {
      setOpen(false);
      return;
    }
    setOpen(false);
    startTransition(() => {
      router.replace(pathname, { locale: next as Locale });
    });
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={isPending}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition ${
          isPending ? 'opacity-60 cursor-wait' : ''
        }`}
        aria-label="Changer de langue"
        aria-expanded={open}
      >
        {compact ? (
          <span className="uppercase font-bold tracking-wider">{locale}</span>
        ) : (
          <>
            <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="uppercase font-bold tracking-wide">{locale}</span>
          </>
        )}
        <ChevronDown className="h-3 w-3 text-slate-400 transition-transform duration-150" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-xl z-50 animate-in fade-in zoom-in-95">
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
            Langues disponibles
          </div>
          <div className="py-1 space-y-0.5">
            {routing.locales.map((loc) => {
              const info = LANGUAGE_LABELS[loc] || {
                label: loc.toUpperCase(),
                native: loc.toUpperCase(),
              };
              const isActive = loc === locale;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => change(loc)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-bold'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 text-[10px] font-bold uppercase text-slate-400">
                      {loc}
                    </span>
                    <span>{info.native}</span>
                  </div>
                  {isActive && <Check className="h-3.5 w-3.5 text-teal-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
