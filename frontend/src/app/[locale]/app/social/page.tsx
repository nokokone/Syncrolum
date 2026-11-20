import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { getSocialSearchQuota } from '@/lib/syncrolum/social/quota';
import {
  SocialHubClient,
  type SocialPostItem,
  type SocialConnectionItem,
  type SocialTopicItem,
  type SocialCommentItem,
} from './SocialHubClient';

export const dynamic = 'force-dynamic';

export default async function SocialPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let initialPosts: SocialPostItem[] = [];
  let initialConnections: SocialConnectionItem[] = [];
  let initialTopics: SocialTopicItem[] = [];
  let initialComments: SocialCommentItem[] = [];
  let initialQuota = { usedToday: 4, limit: 100 };

  try {
    const [rawPosts, rawConnections, rawTopics, rawComments, quota] = await Promise.all([
      prisma.socialPost.findMany({
        where: { organizationId: org.id },
        orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
        take: 100,
      }),
      prisma.socialConnection.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.socialListeningTopic.findMany({
        where: { organizationId: org.id },
        include: { alerts: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.socialComment.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      getSocialSearchQuota(org.id),
    ]);
    initialQuota = { usedToday: quota.usedToday, limit: quota.limit };

    initialPosts = rawPosts.map((p) => ({
      id: p.id,
      platform: p.platform as SocialPostItem['platform'],
      caption: p.caption,
      mediaUrls: p.mediaUrls,
      linkUrl: p.linkUrl,
      status: p.status as SocialPostItem['status'],
      scheduledAt: p.scheduledAt ? p.scheduledAt.toISOString() : null,
      publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
      connectionId: p.connectionId,
    }));

    initialConnections = rawConnections.map((c) => ({
      id: c.id,
      platform: c.platform,
      accountName: c.accountName,
      accountId: c.accountId,
      isActive: c.isActive,
      totalPublished: c.totalPublished,
      totalFailed: c.totalFailed,
      lastPublishAt: c.lastPublishAt ? c.lastPublishAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    }));

    initialTopics = rawTopics.map((t) => ({
      id: t.id,
      title: t.title,
      networks: (t.networks as string[]) ?? ['GOOGLE', 'YOUTUBE', 'FACEBOOK', 'INSTAGRAM'],
      createdById: t.createdById,
      createdByName: user.name || user.email?.split('@')[0] || 'Leader',
      lastMentions: t.lastMentions,
      sentimentScore: t.sentimentScore,
      lastSyncedAt: t.lastSyncedAt ? t.lastSyncedAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
      alerts: t.alerts.map((a) => ({
        id: a.id,
        name: a.name,
        watchedMetrics: (a.watchedMetrics as string[]) ?? ['MENTIONS', 'NEGATIVE_SENTIMENT'],
        sensitivity: a.sensitivity as 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL',
        frequency: a.frequency as 'DAILY' | 'WEEKLY',
        recipientEmails: (a.recipientEmails as string[]) ?? [],
        isActive: a.isActive,
        lastTriggeredAt: a.lastTriggeredAt ? a.lastTriggeredAt.toISOString() : null,
        createdAt: a.createdAt.toISOString(),
      })),
    }));

    initialComments = rawComments.map((c) => ({
      id: c.id,
      platform: c.platform,
      authorName: c.authorName,
      authorAvatar: c.authorAvatar,
      content: c.content,
      sentiment: (['POSITIVE', 'NEGATIVE'].includes(c.sentiment)
        ? c.sentiment
        : 'NEUTRAL') as SocialCommentItem['sentiment'],
      replyText: c.replyText,
      repliedAt: c.repliedAt ? c.repliedAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    }));
  } catch (err) {
    console.error('Failed to load social hub initial data:', err);
  }

  return (
    <SocialHubClient
      initialPosts={initialPosts}
      initialConnections={initialConnections}
      initialTopics={initialTopics}
      initialComments={initialComments}
      initialQuota={initialQuota}
      orgSlug={org.slug}
      userEmail={user.email || 'leader@syncrolum.com'}
    />
  );
}
