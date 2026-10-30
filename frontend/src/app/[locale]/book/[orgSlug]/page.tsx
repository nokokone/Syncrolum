export const runtime = 'nodejs';

import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { PublicBookingClient } from './PublicBookingClient';
import { loadBrand, brandCssVars } from '@/lib/syncrolum/brand';

type Params = { locale: string; orgSlug: string };

export default async function PublicBookingPage({
  params,
}: {
  params: Promise<Params>;
}): Promise<React.ReactElement> {
  const { locale, orgSlug } = await params;
  setRequestLocale(locale);
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    select: { id: true, name: true, bookingSettings: true },
  });
  if (!org) notFound();
  const brand = await loadBrand(org.id);
  const enabled = org.bookingSettings?.enabled ?? true;
  if (!enabled) {
    return (
      <main
        className="flex min-h-screen items-center justify-center px-6 py-16"
        style={{ ...brandCssVars(brand), fontFamily: 'var(--brand-body-font)' }}
      >
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-2xl font-bold text-ink-900">Réservations fermées</h1>
          <p className="mt-3 text-sm text-ink-600">
            Les réservations publiques sont actuellement désactivées pour {org.name}.
          </p>
        </div>
      </main>
    );
  }
  return (
    <div style={{ ...brandCssVars(brand), fontFamily: 'var(--brand-body-font)' }}>
      <PublicBookingClient
        orgSlug={orgSlug}
        orgName={org.name}
        pageTitle={org.bookingSettings?.pageTitle ?? null}
        pageDescription={org.bookingSettings?.pageDescription ?? null}
      />
    </div>
  );
}
