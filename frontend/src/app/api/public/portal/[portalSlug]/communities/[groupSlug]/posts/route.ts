// POST /api/public/portal/[portalSlug]/communities/[groupSlug]/posts — Public post creation
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';

const PostSchema = z.object({
  channelId: z.string().optional(),
  title: z.string().trim().max(120).optional(),
  contentHtml: z.string().trim().min(2).max(4000),
  authorName: z.string().trim().max(100).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ portalSlug: string; groupSlug: string }> },
): Promise<Response> {
  const { portalSlug, groupSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
  });

  if (!config) {
    return NextResponse.json({ error: 'Portail introuvable.' }, { status: 404 });
  }

  const group = await prisma.communityGroup.findFirst({
    where: {
      organizationId: config.organizationId,
      slug: groupSlug,
    },
    include: {
      channels: { orderBy: { order: 'asc' }, take: 1 },
    },
  });

  if (!group) {
    return NextResponse.json({ error: 'Groupe communautaire introuvable.' }, { status: 404 });
  }

  const json = await req.json().catch(() => null);
  const parsed = PostSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Contenu du message invalide.' }, { status: 400 });
  }

  const { channelId, title, contentHtml, authorName } = parsed.data;
  const targetChannelId = channelId || group.channels[0]?.id;

  if (!targetChannelId) {
    return NextResponse.json({ error: 'Aucun canal disponible.' }, { status: 400 });
  }

  // Find or create member
  let member = await prisma.portalMember.findFirst({
    where: { organizationId: config.organizationId },
  });

  if (!member) {
    member = await prisma.portalMember.create({
      data: {
        organizationId: config.organizationId,
        email: `membre-${Date.now()}@syncrolum.com`,
        fullName: authorName || 'Membre Communauté',
        status: 'ACTIVE',
      },
    });
  }

  const post = await prisma.communityPost.create({
    data: {
      groupId: group.id,
      channelId: targetChannelId,
      memberId: member.id,
      title: title || null,
      contentHtml,
      likesCount: 0,
      pinned: false,
    },
    include: {
      channel: { select: { name: true } },
    },
  });

  return NextResponse.json({
    success: true,
    post: {
      id: post.id,
      channelId: post.channelId,
      channelName: post.channel.name,
      title: post.title,
      contentHtml: post.contentHtml,
      likesCount: post.likesCount,
      pinned: post.pinned,
      createdAt: post.createdAt.toISOString(),
      authorName: authorName || member.fullName || 'Membre',
    },
  });
}
