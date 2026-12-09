export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateThreadSchema = z.object({
  contactId: z.string().min(1, 'contactId is required'),
  assignedToId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const tab = url.searchParams.get('tab') || 'recents'; // unread | recents | starred | all
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';
    const channel = url.searchParams.get('channel') || '';
    const assignedToId = url.searchParams.get('assignedToId') || '';
    const sort = url.searchParams.get('sort') || 'latest'; // latest | oldest

    const where: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (tab === 'unread') {
      where.unreadCount = { gt: 0 };
      where.status = { not: 'ARCHIVED' };
    } else if (tab === 'starred') {
      where.isStarred = true;
      where.status = { not: 'ARCHIVED' };
    } else if (tab === 'recents') {
      where.status = { not: 'ARCHIVED' };
    } // 'all' displays all non-archived or all

    if (channel && ['SMS', 'WHATSAPP', 'EMAIL', 'INTERNAL'].includes(channel.toUpperCase())) {
      where.lastChannel = channel.toUpperCase();
    }

    if (assignedToId) {
      where.assignedToId = assignedToId;
    }

    if (search) {
      where.OR = [
        { contact: { firstName: { contains: search, mode: 'insensitive' } } },
        { contact: { lastName: { contains: search, mode: 'insensitive' } } },
        { contact: { email: { contains: search, mode: 'insensitive' } } },
        { contact: { phone: { contains: search, mode: 'insensitive' } } },
        { contact: { company: { contains: search, mode: 'insensitive' } } },
        { lastMessagePreview: { contains: search, mode: 'insensitive' } },
      ];
    }

    const orderBy: Array<Record<string, 'asc' | 'desc'>> =
      sort === 'oldest'
        ? [{ lastMessageAt: 'asc' }, { updatedAt: 'asc' }]
        : [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }];

    const threads = await prisma.conversationThread.findMany({
      where,
      orderBy,
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            company: true,
            stage: true,
            tags: true,
            dndSettingsJson: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      take: 100,
    });

    // Counts for tabs
    const [unreadTotal, starredTotal, allTotal] = await Promise.all([
      prisma.conversationThread.count({
        where: {
          organizationId: auth.organizationId,
          unreadCount: { gt: 0 },
          status: { not: 'ARCHIVED' },
        },
      }),
      prisma.conversationThread.count({
        where: {
          organizationId: auth.organizationId,
          isStarred: true,
          status: { not: 'ARCHIVED' },
        },
      }),
      prisma.conversationThread.count({
        where: { organizationId: auth.organizationId, status: { not: 'ARCHIVED' } },
      }),
    ]);

    return NextResponse.json({
      threads,
      counts: {
        unread: unreadTotal,
        starred: starredTotal,
        all: allTotal,
      },
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateThreadSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const { contactId, assignedToId } = parsed.data;

    // Check contact exists in this org
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId: auth.organizationId },
    });
    if (!contact) {
      return jsonError('CONTACT_NOT_FOUND', 404, 'Contact introuvable dans cette organisation');
    }

    // Upsert conversation thread for (organizationId, contactId)
    const thread = await prisma.conversationThread.upsert({
      where: {
        organizationId_contactId: {
          organizationId: auth.organizationId,
          contactId,
        },
      },
      update: {
        status: 'OPEN',
        ...(assignedToId !== undefined ? { assignedToId } : {}),
      },
      create: {
        organizationId: auth.organizationId,
        contactId,
        assignedToId: assignedToId || null,
        status: 'OPEN',
        lastChannel: contact.phone ? 'SMS' : 'EMAIL',
      },
      include: {
        contact: true,
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ thread }, { status: 201 });
  });
}
