'use client';

/* =======================================================================
   V32 — Switcher de langue pour la landing publique.

   Utilise le routing next-intl existant (fr, en, es, de, ar définis
   dans src/i18n/routing.ts) via useRouter / usePathname de
   @/i18n/navigation. La bascule change l'URL vers /<newLocale>/... et
   next-intl se charge de recharger les messages correspondants.

   Pour AR, le composant parent applique dir="rtl" sur son wrapper
   principal (via getLocaleMeta(locale).dir).
   ======================================================================= */

import { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from '@/i18n/navigation';
import { ChevronDown } from 'lucide-react';
import { SUPPORTED_LOCALES, getLocaleMeta, type SupportedLocale } from '@/lib/platformRoutes';

interface LanguageSwitcherProps {
  locale: SupportedLocale;
  /** 'light' sur fond ivoire, 'dark' sur panneau sombre. */
  tone?: 'light' | 'dark';
}

export function LanguageSwitcher({ locale, tone = 'light' }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const current = getLocaleMeta(locale);

  // Fermer en cliquant à l'extérieur
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const changeLocale = (code: SupportedLocale) => {
    setOpen(false);
    if (code === locale) return;
    router.replace(pathname, { locale: code });
  };

  const isDark = tone === 'dark';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Langue actuelle : ${current.nativeLabel}. Changer de langue.`}
        className={`inline-flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
          isDark
            ? 'border-[#1F2B26] bg-[#151F1B] text-[#F4F1EA] hover:bg-[#0E1512]'
            : 'border-[#E3DDD2] bg-white text-[#0E1512] hover:bg-[#FAF8F4]'
        }`}
      >
        <span aria-hidden="true">{current.flag}</span>
        <span>{current.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
          strokeWidth={2.2}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Sélection de la langue"
          className={`absolute right-0 top-full z-50 mt-1.5 min-w-[180px] overflow-hidden rounded-[12px] border shadow-[0_8px_24px_-8px_rgba(14,21,18,0.12)] ${
            isDark
              ? 'border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA]'
              : 'border-[#E3DDD2] bg-white text-[#0E1512]'
          }`}
        >
          {SUPPORTED_LOCALES.map((l) => {
            const selected = l.code === locale;
            return (
              <li key={l.code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => changeLocale(l.code)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-xs transition ${
                    selected
                      ? isDark
                        ? 'bg-[#1FD67A]/15 font-bold text-[#1FD67A]'
                        : 'bg-[#1FD67A]/15 font-bold text-[#0B5D35]'
                      : isDark
                        ? 'hover:bg-[#151F1B]'
                        : 'hover:bg-[#FAF8F4]'
                  }`}
                  dir={l.dir}
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true">{l.flag}</span>
                    <span className="font-mono tabular-nums">{l.label}</span>
                    <span className={isDark ? 'text-[#9AA6A0]' : 'text-[#6E7A74]'}>
                      {l.nativeLabel}
                    </span>
                  </span>
                  {l.code === 'fr' && (
                    <span
                      className={`rounded-[6px] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
                        isDark ? 'bg-[#1F2B26] text-[#9AA6A0]' : 'bg-[#FAF8F4] text-[#6E7A74]'
                      }`}
                    >
                      Défaut
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
