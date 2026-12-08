// GET, POST /api/syncrolum/memberships/communities/[id]/posts — Community posts & replies
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const CreatePostSchema = z.object({
  channelId: z.string().trim().min(1),
  title: z.string().trim().optional(),
  contentHtml: z.string().trim().min(1),
  attachmentsJson: z.any().optional(),
  parentId: z.string().trim().nullable().optional(),
  pinned: z.boolean().default(false),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const channelId = searchParams.get('channelId');

    const posts = await prisma.communityPost.findMany({
      where: {
        groupId: id,
        group: { organizationId: auth.organizationId },
        parentId: null,
        ...(channelId ? { channelId } : {}),
      },
      include: {
        channel: { select: { id: true, name: true, slug: true, type: true } },
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        replies: {
          include: {
            member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });

    return NextResponse.json({ posts });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const group = await prisma.communityGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!group) return jsonError('Groupe communautaire introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = CreatePostSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const adminUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { email: true, name: true },
    });

    let member = await prisma.portalMember.findFirst({
      where: {
        organizationId: auth.organizationId,
        email: adminUser?.email || 'admin@syncrolum.com',
      },
    });
    if (!member) {
      member = await prisma.portalMember.create({
        data: {
          organizationId: auth.organizationId,
          email: adminUser?.email || 'admin@syncrolum.com',
          fullName: adminUser?.name || 'Administrateur',
          status: 'ACTIVE',
        },
      });
    }

    // Incrémenter les points du membre dans la communauté (+10 par post, +5 par réponse)
    const pointsDelta = parsed.data.parentId ? 5 : 10;
    await prisma.communityMember.upsert({
      where: {
        groupId_memberId: {
          groupId: group.id,
          memberId: member.id,
        },
      },
      update: {
        points30d: { increment: pointsDelta },
      },
      create: {
        groupId: group.id,
        memberId: member.id,
        role: 'ADMIN',
        points30d: pointsDelta,
      },
    });

    const post = await prisma.communityPost.create({
      data: {
        groupId: group.id,
        channelId: parsed.data.channelId,
        memberId: member.id,
        parentId: parsed.data.parentId || null,
        title: parsed.data.title || null,
        contentHtml: parsed.data.contentHtml,
        attachmentsJson: parsed.data.attachmentsJson || [],
        pinned: parsed.data.pinned,
      },
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        channel: { select: { id: true, name: true, type: true } },
      },
    });

    return NextResponse.json({ success: true, post });
  });
}
