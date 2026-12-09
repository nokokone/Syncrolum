export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { assertSafePublicUrl } from '@/lib/syncrolum/ai/parsers/web-parser';

const CreateTriggerLinkSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est obligatoire').max(100),
  destinationUrl: z.string().trim().url('URL de destination invalide'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-_]+$/, 'Slug alphanumérique uniquement')
    .optional(),
  description: z.string().trim().max(500).optional().nullable(),
});

function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
  const randomSuffix = Math.random().toString(36).substring(2, 6);
  return `${base || 'link'}-${randomSuffix}`;
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() || '';

    const where: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { destinationUrl: { contains: search, mode: 'insensitive' } },
      ];
    }

    const links = await prisma.triggerLink.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { clicks: true },
        },
      },
    });

    return NextResponse.json({ links });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateTriggerLinkSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const { name, destinationUrl, description } = parsed.data;

    try {
      assertSafePublicUrl(destinationUrl);
    } catch (err: unknown) {
      return jsonError(
        'UNSAFE_URL',
        400,
        (err instanceof Error ? err.message : undefined) || 'URL non autorisée',
      );
    }

    let finalSlug = parsed.data.slug || generateSlug(name);
    // Ensure slug uniqueness
    let existing = await prisma.triggerLink.findUnique({ where: { slug: finalSlug } });
    let attempts = 0;
    while (existing && attempts < 5) {
      attempts++;
      finalSlug = `${generateSlug(name)}-${attempts}`;
      existing = await prisma.triggerLink.findUnique({ where: { slug: finalSlug } });
    }

    if (existing) {
      return jsonError('SLUG_CONFLICT', 409, 'Cet identifiant de lien est déjà utilisé');
    }

    const link = await prisma.triggerLink.create({
      data: {
        organizationId: auth.organizationId,
        name,
        destinationUrl,
        slug: finalSlug,
        description: description || null,
        isActive: true,
      },
    });

    return NextResponse.json({ link }, { status: 201 });
  });
}
