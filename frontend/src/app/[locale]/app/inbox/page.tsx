import React from 'react';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUserOrRedirect } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { InboxClient, type InitialInboxMessage } from './InboxClient';

export default async function InboxPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // 1. Authentification SSR stricte avec redirection (P0 / T-01)
  const user = await getCurrentUserOrRedirect(`/${locale}/login`);

  // 2. Récupération sécurisée de l'organisation active du user (P0 / T-02)
  const currentOrgId = user.currentOrganizationId;

  if (!currentOrgId) {
    redirect(`/${locale}/app/onboarding`);
  }

  // 3. REQUÊTE ÉTANCHE (P0 / T-02) : Le verrou Multi-Tenant
  let inboxMessages: InitialInboxMessage[] = [];
  try {
    inboxMessages = await prisma.emailJob.findMany({
      where: {
        organizationId: currentOrgId, // Le verrou Multi-Tenant
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        to: true,
        subject: true,
        status: true,
        createdAt: true,
      },
    });
  } catch (err) {
    console.error('[InboxPage] Failed to fetch recent messages:', err);
  }

  return <InboxClient initialMessages={inboxMessages} currentOrgId={currentOrgId} />;
}
