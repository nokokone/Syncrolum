// White-label helper. Loads the BrandBoard of an organization and converts
// it to CSS custom properties so public pages (sites, booking, testimonial
// collection) take on the owner's brand automatically.
//
// Safe defaults are inlined: a missing BrandBoard renders Syncrolum's own
// palette. We never leak the agency's board into a sub-account's page -
// each org has its own board, and the page knows which org owns it.

import 'server-only';
import { prisma } from '@/lib/server/prisma';

export type Brand = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  neutralDark: string;
  neutralLight: string;
  headingFont: string;
  bodyFont: string;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
  tagline: string | null;
  orgName: string;
};

const DEFAULT: Omit<Brand, 'orgName'> = {
  primaryColor: '#0e7490',
  secondaryColor: '#0891b2',
  accentColor: '#f59e0b',
  neutralDark: '#0f172a',
  neutralLight: '#f8fafc',
  headingFont: 'Inter',
  bodyFont: 'Inter',
  logoLightUrl: null,
  logoDarkUrl: null,
  faviconUrl: null,
  tagline: null,
};

export async function loadBrand(organizationId: string): Promise<Brand> {
  const [org, board] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true },
    }),
    prisma.brandBoard.findUnique({
      where: { organizationId },
    }),
  ]);
  const orgName = org?.name ?? 'Syncrolum';
  if (!board) return { ...DEFAULT, orgName };
  return {
    primaryColor: board.primaryColor,
    secondaryColor: board.secondaryColor,
    accentColor: board.accentColor,
    neutralDark: board.neutralDark,
    neutralLight: board.neutralLight,
    headingFont: board.headingFont,
    bodyFont: board.bodyFont,
    logoLightUrl: board.logoLightUrl,
    logoDarkUrl: board.logoDarkUrl,
    faviconUrl: board.faviconUrl,
    tagline: board.tagline,
    orgName,
  };
}

/**
 * Build the CSS variable style object we attach to the public page root
 * so Tailwind components can read `var(--brand-primary)` etc. The brand
 * values override the global tokens only inside the scoped container.
 */
export function brandCssVars(brand: Brand): Record<string, string> {
  return {
    '--brand-primary': brand.primaryColor,
    '--brand-secondary': brand.secondaryColor,
    '--brand-accent': brand.accentColor,
    '--brand-dark': brand.neutralDark,
    '--brand-light': brand.neutralLight,
    '--brand-heading-font': `${brand.headingFont}, system-ui, sans-serif`,
    '--brand-body-font': `${brand.bodyFont}, system-ui, sans-serif`,
  };
}
