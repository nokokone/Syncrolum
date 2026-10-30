// Public testimonial submission page served at /{locale}/t/{orgSlug}.
// No auth. Owners share this link with their customers.
export const runtime = 'nodejs';

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { PublicTestimonialForm } from './PublicTestimonialForm';

type Params = { locale: string; orgSlug: string };

export default async function PublicTestimonialPage({
  params,
}: {
  params: Promise<Params>;
}): Promise<React.ReactElement> {
  const { orgSlug } = await params;
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    select: { id: true, name: true },
  });
  if (!org) notFound();
  return (
    <main className="min-h-screen bg-gradient-to-br from-ink-50 to-white px-6 py-16">
      <div className="mx-auto max-w-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-ink-900">
            Partagez votre expérience avec <span className="text-brand-700">{org.name}</span>
          </h1>
          <p className="mt-3 text-sm text-ink-600">
            Votre témoignage sera publié après modération.
          </p>
        </div>
        <PublicTestimonialForm orgSlug={orgSlug} />
        <p className="mt-10 text-center text-xs text-ink-500">
          Propulsé par{' '}
          <a
            href="https://www.syncrolum.com"
            className="font-medium text-brand-700 hover:underline"
          >
            Syncrolum
          </a>
        </p>
      </div>
    </main>
  );
}
