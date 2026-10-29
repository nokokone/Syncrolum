'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { useTransition } from 'react';

export function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const change = (next: string) => {
    if (next === locale) return;
    startTransition(() => {
      router.replace(pathname, { locale: next as 'fr' | 'en' });
    });
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white p-0.5 text-sm ${
        isPending ? 'opacity-60' : ''
      }`}
    >
      {routing.locales.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => change(loc)}
          className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
            loc === locale
              ? 'bg-ink-900 text-white'
              : 'text-ink-600 hover:text-ink-900'
          } ${compact ? 'text-xs' : ''}`}
          aria-label={loc === 'fr' ? 'Français' : 'English'}
        >
          {loc.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
