// GET, POST /api/syncrolum/memberships/communities — Manage community groups
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateCommunitySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(150).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  isPublic: z.boolean().default(true),
  faviconUrl: z.string().trim().nullable().optional(),
  coverImageUrl: z.string().trim().nullable().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const groups = await prisma.communityGroup.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        channels: { orderBy: { order: 'asc' } },
        _count: {
          select: {
            members: true,
            posts: true,
            courses: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ groups });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateCommunitySchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const baseSlug = parsed.data.slug || slugify(parsed.data.name) || 'groupe';
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.communityGroup.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const adminUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { email: true, name: true },
    });

    const group = await prisma.communityGroup.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        isPublic: parsed.data.isPublic,
        faviconUrl: parsed.data.faviconUrl || null,
        coverImageUrl: parsed.data.coverImageUrl || null,
        ownerEmail: adminUser?.email || null,
        channels: {
          create: [
            {
              name: 'Général',
              slug: 'general',
              description: 'Échanges et discussions générales',
              type: 'DISCUSSION',
              order: 0,
            },
            {
              name: 'Ressources & Cours',
              slug: 'ressources',
              description: 'Supports de formation et guides',
              type: 'LEARNING',
              order: 1,
            },
            {
              name: 'Événements & Lives',
              slug: 'evenements',
              description: 'Webinaires et sessions questions/réponses',
              type: 'EVENTS',
              order: 2,
            },
            {
              name: 'Chat Libre',
              slug: 'chat-libre',
              description: 'Conversations informelles entre membres',
              type: 'CHAT',
              order: 3,
            },
          ],
        },
      },
      include: {
        channels: true,
      },
    });

    // Ajouter le créateur comme propriétaire membre
    if (adminUser?.email) {
      let member = await prisma.portalMember.findFirst({
        where: { organizationId: auth.organizationId, email: adminUser.email },
      });
      if (!member) {
        member = await prisma.portalMember.create({
          data: {
            organizationId: auth.organizationId,
            email: adminUser.email,
            fullName: adminUser.name || 'Admin',
            status: 'ACTIVE',
          },
        });
      }
      await prisma.communityMember.create({
        data: {
          groupId: group.id,
          memberId: member.id,
          role: 'OWNER',
          points30d: 50,
        },
      });
    }

    return NextResponse.json({ success: true, group });
  });
}
