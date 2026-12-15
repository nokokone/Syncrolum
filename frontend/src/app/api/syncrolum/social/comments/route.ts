export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const ReplySchema = z.object({
  commentId: z.string(),
  replyText: z.string().trim().min(1).max(2000),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let comments = await prisma.socialComment.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Seed realistic comments if brand new org
    if (comments.length === 0) {
      const mockComments = [
        {
          organizationId: auth.organizationId,
          platform: 'linkedin',
          authorName: 'Alexandre Diop',
          authorAvatar:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop',
          content:
            'Excellente analyse sur la duplication d’équipe MLM ! Comment peut-on tester le tunnel avec Wave ?',
          sentiment: 'POSITIVE',
        },
        {
          organizationId: auth.organizationId,
          platform: 'instagram',
          authorName: 'Fatou Traoré',
          authorAvatar:
            'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop',
          content: 'Le carrousel est ultra clair, merci pour le partage des chiffres 👏🔥',
          sentiment: 'POSITIVE',
        },
        {
          organizationId: auth.organizationId,
          platform: 'facebook',
          authorName: 'Kouassi Konan',
          authorAvatar:
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop',
          content: 'Est-ce que le Closer IA répond aussi aux vocaux sur WhatsApp ?',
          sentiment: 'NEUTRAL',
        },
      ];

      await prisma.socialComment.createMany({
        data: mockComments,
      });

      comments = await prisma.socialComment.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
      });
    }

    return NextResponse.json({
      comments: comments.map((c) => ({
        id: c.id,
        platform: c.platform,
        authorName: c.authorName,
        authorAvatar: c.authorAvatar,
        content: c.content,
        sentiment: c.sentiment,
        replyText: c.replyText,
        repliedAt: c.repliedAt ? c.repliedAt.toISOString() : null,
        createdAt: c.createdAt.toISOString(),
      })),
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = ReplySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { commentId, replyText } = parsed.data;

    // Isolation multi-tenant : on ne répond qu'à un commentaire de
    // l'organisation de la session (404 sinon, pour ne rien révéler).
    const owned = await prisma.socialComment.findFirst({
      where: { id: commentId, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!owned) {
      return jsonError('NOT_FOUND', 404);
    }

    const updated = await prisma.socialComment.update({
      where: { id: owned.id },
      data: {
        replyText,
        repliedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, comment: updated });
  });
}
