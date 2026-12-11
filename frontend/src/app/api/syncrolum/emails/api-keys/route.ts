import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { requireOrgCapability } from '@/lib/server/middleware/require-capability';
import { generateApiKey } from '@/lib/syncrolum/email/smtp-crypto';

export const runtime = 'nodejs';

const CreateKeySchema = z.object({
  name: z.string().min(1).max(80),
  isLive: z.boolean().default(true),
});

const RevokeKeySchema = z.object({
  id: z.string().uuid(),
});

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const keys = await prisma.emailApiKey.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        lastUsedAt: true,
        revokedAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      keys: keys.map((k) => ({
        ...k,
        lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
        revokedAt: k.revokedAt ? k.revokedAt.toISOString() : null,
        createdAt: k.createdAt.toISOString(),
      })),
    });
  });
}

export async function POST(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: true });
    if (ctx instanceof NextResponse) return ctx;
    // Accès API : Unlimited / Growth et au-dessus. La lecture et la
    // révocation des clés existantes restent ouvertes après un downgrade.
    const gate = await requireOrgCapability(ctx.organizationId, 'CAN_USE_API');
    if (gate instanceof NextResponse) return gate;

    const body = await req.json().catch(() => null);
    const parsed = CreateKeySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { name, isLive } = parsed.data;
    const { rawKey, keyPrefix, keyHash } = generateApiKey(isLive);

    const created = await prisma.emailApiKey.create({
      data: {
        organizationId: ctx.organizationId,
        name,
        keyPrefix,
        keyHash,
      },
    });

    return NextResponse.json({
      ok: true,
      key: {
        id: created.id,
        name: created.name,
        keyPrefix: created.keyPrefix,
        secretKey: rawKey, // Renvoyé UNIQUEMENT à la création
        createdAt: created.createdAt.toISOString(),
      },
    });
  });
}

export async function DELETE(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: true });
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json().catch(() => null);
    const parsed = RevokeKeySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { id } = parsed.data;

    const existing = await prisma.emailApiKey.findFirst({
      where: { id, organizationId: ctx.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.emailApiKey.update({
      where: { id },
      data: { revokedAt: new Date() },
    });

    return NextResponse.json({ ok: true, revokedId: id });
  });
}
