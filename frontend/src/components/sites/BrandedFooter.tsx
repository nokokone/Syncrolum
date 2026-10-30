// Shared public footer: shows the org's logo + tagline when available,
// otherwise falls back to a neutral "Powered by Syncrolum" line.

import type { Brand } from '@/lib/syncrolum/brand';

export function BrandedFooter({ brand }: { brand: Brand }) {
  const hasLogo = brand.logoLightUrl || brand.logoDarkUrl;
  return (
    <footer className="border-t border-ink-200 px-6 py-8 text-center text-xs text-ink-500">
      {hasLogo && (
        <img
          src={brand.logoLightUrl ?? brand.logoDarkUrl ?? ''}
          alt={brand.orgName}
          className="mx-auto mb-3 h-8 object-contain"
        />
      )}
      {brand.tagline && <p className="mb-2 text-sm font-medium text-ink-700">{brand.tagline}</p>}
      <p>
        © {new Date().getFullYear()} {brand.orgName} · Propulsé par{' '}
        <a href="https://www.syncrolum.com" className="font-medium text-brand-700 hover:underline">
          Syncrolum
        </a>
      </p>
    </footer>
  );
}
