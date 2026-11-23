import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { PageBuilderClient } from './PageBuilderClient';

export default async function PageBuilderPage({
  params,
}: {
  params: Promise<{ locale: string; pageId: string }>;
}) {
  const { locale, pageId } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const page = await prisma.sitePage.findFirst({
    where: {
      id: pageId,
      OR: [{ organizationId: org.id }, { project: { organizationId: org.id } }],
    },
    include: {
      project: {
        include: {
          pages: { select: { id: true, name: true, path: true, order: true } },
          domain: { select: { id: true, hostname: true } },
        },
      },
      pageProducts: {
        include: {
          product: { select: { id: true, title: true, productType: true } },
          price: { select: { id: true, name: true, amount: true, currency: true } },
        },
      },
    },
  });

  if (!page) redirect(`/${locale}/app/sites`);

  return (
    <Suspense fallback={null}>
      <PageBuilderClient
        initialPage={JSON.parse(JSON.stringify(page))}
        locale={locale}
      />
    </Suspense>
  );
}
