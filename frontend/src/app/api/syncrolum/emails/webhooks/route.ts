export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const CreateWebhookSchema = z.object({
  url: z.string().url().max(500),
  events: z.array(z.string()).default(['DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'COMPLAINED']),
});

const UpdateWebhookSchema = z.object({
  id: z.string(),
  isActive: z.boolean().optional(),
  events: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const endpoints = await prisma.emailWebhookEndpoint.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        url: true,
        events: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ endpoints });
  });
}

export async function POST(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { url, events } = parsed.data;

    // Génération du secret HMAC-SHA256
    const secret = `whsec_${crypto.randomBytes(24).toString('hex')}`;

    const endpoint = await prisma.emailWebhookEndpoint.create({
      data: {
        organizationId: auth.organizationId,
        url,
        secretHash: secret,
        events,
        isActive: true,
      },
    });

    return NextResponse.json({
      endpoint: {
        id: endpoint.id,
        url: endpoint.url,
        events: endpoint.events,
        isActive: endpoint.isActive,
        createdAt: endpoint.createdAt,
      },
      secret, // Retourné une seule fois
    });
  });
}

export async function PATCH(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateWebhookSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { id, isActive, events } = parsed.data;

    const existing = await prisma.emailWebhookEndpoint.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const updated = await prisma.emailWebhookEndpoint.update({
      where: { id },
      data: {
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(Array.isArray(events) ? { events } : {}),
      },
    });

    return NextResponse.json({ endpoint: updated });
  });
}

export async function DELETE(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return jsonError('MISSING_ID', 400);

    const existing = await prisma.emailWebhookEndpoint.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.emailWebhookEndpoint.delete({ where: { id } });

    return NextResponse.json({ success: true });
  });
}
