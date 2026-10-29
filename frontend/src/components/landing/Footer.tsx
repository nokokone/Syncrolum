import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';

export function Footer() {
  const t = useTranslations('footer');
  const year = new Date().getFullYear();

  const sections = [
    {
      title: t('product'),
      links: [
        { href: '/features', label: t('links.features') },
        { href: '/pricing', label: t('links.pricing') },
        { href: '/#integrations', label: t('links.integrations') },
      ],
    },
    {
      title: t('company'),
      links: [
        { href: '/about', label: t('links.about') },
        { href: '/contact', label: t('links.contact') },
      ],
    },
    {
      title: t('legal'),
      links: [
        { href: '/legal/terms', label: t('links.terms') },
        { href: '/legal/privacy', label: t('links.privacy') },
      ],
    },
  ];

  return (
    <footer className="border-t border-ink-200 bg-ink-50">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-5">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-sm text-ink-600">{t('tagline')}</p>
            <div className="mt-5">
              <LocaleSwitcher />
            </div>
          </div>
          {sections.map((section) => (
            <div key={section.title}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                {section.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-700 transition-colors hover:text-brand-700"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-ink-200 pt-8 text-sm text-ink-500 md:flex-row">
          <p>{t('copyright', { year })}</p>
          <p className="text-xs">{t('madeIn')}</p>
        </div>
      </div>
    </footer>
  );
}
