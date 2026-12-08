// POST, DELETE /api/syncrolum/memberships/communities/[id]/channels
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateChannelSchema = z.object({
  name: z.string().trim().min(1).max(64),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().optional(),
  type: z.enum(['DISCUSSION', 'LEARNING', 'EVENTS', 'CHAT']).default('DISCUSSION'),
  order: z.number().int().default(0),
});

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
    const parsed = CreateChannelSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const slug = parsed.data.slug || slugify(parsed.data.name) || 'canal';
    const channel = await prisma.communityChannel.create({
      data: {
        groupId: group.id,
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        type: parsed.data.type,
        order: parsed.data.order,
      },
    });

    return NextResponse.json({ success: true, channel });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const channelId = searchParams.get('channelId');
    if (!channelId) return jsonError('channelId requis.', 400);

    const channel = await prisma.communityChannel.findFirst({
      where: { id: channelId, groupId: id, group: { organizationId: auth.organizationId } },
    });
    if (!channel) return jsonError('Canal introuvable.', 404);

    await prisma.communityChannel.delete({ where: { id: channelId } });
    return NextResponse.json({ success: true, deletedId: channelId });
  });
}
