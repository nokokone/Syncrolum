export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const SnippetSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est obligatoire').max(100),
  body: z.string().trim().min(1, 'Le contenu est obligatoire'),
  channel: z.enum(['EMAIL', 'SMS', 'WHATSAPP', 'ALL']).default('ALL'),
  folderId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const folderId = url.searchParams.get('folderId');
    const channel = url.searchParams.get('channel');
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';

    const where: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (folderId) {
      where.folderId = folderId;
    }

    if (channel && channel !== 'ALL') {
      where.channel = { in: [channel, 'ALL'] };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { body: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [snippets, folders] = await Promise.all([
      prisma.marketingSnippet.findMany({
        where,
        include: { folder: { select: { id: true, name: true } } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.marketingSnippetFolder.findMany({
        where: { organizationId: auth.organizationId },
        include: {
          _count: {
            select: { snippets: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({
      snippets,
      folders,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = SnippetSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const created = await prisma.marketingSnippet.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        body: parsed.data.body,
        channel: parsed.data.channel,
        folderId: parsed.data.folderId || null,
      },
      include: { folder: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ snippet: created }, { status: 201 });
  });
}
