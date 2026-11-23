import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { CommunityClientView } from './CommunityClientView';

export default async function PublicCommunityGroupPage({
  params,
}: {
  params: Promise<{ portalSlug: string; groupSlug: string }>;
}) {
  const { portalSlug, groupSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
    include: {
      organization: { select: { id: true, name: true } },
    },
  });

  if (!config) {
    notFound();
  }

  const group = await prisma.communityGroup.findFirst({
    where: {
      organizationId: config.organizationId,
      slug: groupSlug,
    },
    include: {
      channels: {
        orderBy: { order: 'asc' },
      },
      members: {
        include: {
          member: {
            select: {
              fullName: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { points30d: 'desc' },
        take: 20,
      },
      posts: {
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: {
          member: { select: { fullName: true, email: true, avatarUrl: true } },
          channel: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!group) {
    notFound();
  }

  return (
    <CommunityClientView
      portalSlug={portalSlug}
      portalName={config.portalName}
      group={{
        id: group.id,
        name: group.name,
        slug: group.slug,
        description: group.description,
        isPublic: group.isPublic,
        coverImageUrl: group.coverImageUrl,
        faviconUrl: group.faviconUrl,
        channels: group.channels.map((ch) => ({
          id: ch.id,
          name: ch.name,
          slug: ch.slug,
          type: ch.type,
        })),
        members: group.members.map((m) => ({
          id: m.id,
          role: m.role,
          points30d: m.points30d,
          fullName: m.member?.fullName || m.member?.email?.split('@')[0] || 'Membre',
          avatarUrl: m.member?.avatarUrl,
        })),
        posts: group.posts.map((p) => ({
          id: p.id,
          channelId: p.channelId,
          channelName: p.channel?.name || 'Général',
          title: p.title,
          contentHtml: p.contentHtml,
          likesCount: p.likesCount,
          pinned: p.pinned,
          createdAt: p.createdAt.toISOString(),
          authorName: p.member?.fullName || p.member?.email?.split('@')[0] || 'Membre',
          authorAvatar: p.member?.avatarUrl,
        })),
      }}
    />
  );
}
