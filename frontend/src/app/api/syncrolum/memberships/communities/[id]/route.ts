// GET, PATCH, DELETE /api/syncrolum/memberships/communities/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateCommunitySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().max(150).nullable().optional(),
  isPublic: z.boolean().optional(),
  faviconUrl: z.string().trim().nullable().optional(),
  coverImageUrl: z.string().trim().nullable().optional(),
  ownerEmail: z.string().trim().email().optional(),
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
    const group = await prisma.communityGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        channels: { orderBy: { order: 'asc' } },
        members: {
          include: {
            member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
          },
          orderBy: { points30d: 'desc' },
          take: 50,
        },
        _count: {
          select: { members: true, posts: true, courses: true },
        },
      },
    });

    if (!group) return jsonError('Groupe communautaire introuvable.', 404);

    // Leaderboard 30 jours (top 10 membres par points)
    const leaderboard = group.members.slice(0, 10).map((m, index) => ({
      rank: index + 1,
      memberId: m.memberId,
      name: m.member.fullName || m.member.email.split('@')[0],
      email: m.member.email,
      avatarUrl: m.member.avatarUrl,
      role: m.role,
      points30d: m.points30d,
    }));

    return NextResponse.json({ group, leaderboard });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.communityGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('Groupe communautaire introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateCommunitySchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const updated = await prisma.communityGroup.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.slug ? { slug: parsed.data.slug } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.isPublic !== undefined ? { isPublic: parsed.data.isPublic } : {}),
        ...(parsed.data.faviconUrl !== undefined ? { faviconUrl: parsed.data.faviconUrl } : {}),
        ...(parsed.data.coverImageUrl !== undefined
          ? { coverImageUrl: parsed.data.coverImageUrl }
          : {}),
        ...(parsed.data.ownerEmail ? { ownerEmail: parsed.data.ownerEmail } : {}),
      },
    });

    return NextResponse.json({ success: true, group: updated });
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
    const existing = await prisma.communityGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('Groupe communautaire introuvable.', 404);

    await prisma.communityGroup.delete({ where: { id } });
    return NextResponse.json({ success: true, deletedId: id });
  });
}
