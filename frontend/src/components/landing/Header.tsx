'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export function Header() {
  const t = useTranslations('nav');
  const tCta = useTranslations('cta');
  const [open, setOpen] = useState(false);

  const links = [
    { href: '/features', label: t('features') },
    { href: '/pricing', label: t('pricing') },
    { href: '/about', label: t('about') },
    { href: '/contact', label: t('contact') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/60 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Syncrolum home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-ink-600 transition-colors hover:text-ink-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <LocaleSwitcher />
          <Link
            href="/login"
            className="text-sm font-medium text-ink-700 hover:text-ink-900"
          >
            {t('login')}
          </Link>
          <Link href="/signup" className="btn btn-primary text-sm">
            {tCta('startTrial')}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-md p-2 text-ink-700 md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink-200 bg-white md:hidden">
          <div className="space-y-1 px-4 py-3">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex items-center justify-between gap-2 pt-3">
              <LocaleSwitcher />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <Link href="/login" className="btn btn-secondary w-full text-sm">
                {t('login')}
              </Link>
              <Link href="/signup" className="btn btn-primary w-full text-sm">
                {tCta('startTrial')}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
