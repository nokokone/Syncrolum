import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { AskAiWorkspaceClient } from './AskAiWorkspaceClient';

export const dynamic = 'force-dynamic';

export default async function AskAiPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let initialConversations: Array<{
    id: string;
    title: string;
    messageCount: number;
    createdAt: string;
    updatedAt: string;
  }> = [];

  try {
    const list = await prisma.askAiConversation.findMany({
      where: { organizationId: org.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: { messages: true },
        },
      },
      take: 50,
    });

    initialConversations = list.map((c) => ({
      id: c.id,
      title: c.title,
      messageCount: c._count.messages,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));
  } catch (err) {
    console.error('Failed to load ask-ai conversations:', err);
  }

  return <AskAiWorkspaceClient initialConversations={initialConversations} orgSlug={org.slug} />;
}
