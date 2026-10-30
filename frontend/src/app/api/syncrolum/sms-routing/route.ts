import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

export const runtime = 'nodejs';

const PutSchema = z.object({
  country: z
    .string()
    .trim()
    .refine((v) => v === 'DEFAULT' || /^[A-Z]{2}$/.test(v), 'bad country'),
  providerConfigIds: z.array(z.string().cuid()).min(1).max(10),
});

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;
    const rules = await prisma.smsRoutingRule.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        providers: {
          orderBy: { position: 'asc' },
          include: {
            providerConfig: {
              select: { id: true, name: true, providerKey: true, isActive: true },
            },
          },
        },
      },
      orderBy: [{ country: 'asc' }],
    });
    return NextResponse.json({
      items: rules.map((r) => ({
        id: r.id,
        country: r.country,
        providers: r.providers.map((p) => ({
          id: p.providerConfig.id,
          name: p.providerConfig.name,
          providerKey: p.providerConfig.providerKey,
          isActive: p.providerConfig.isActive,
          position: p.position,
        })),
      })),
    });
  });
}

/** Upsert a routing rule for a single country (replaces its ordered provider list). */
export async function PUT(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    const parsed = PutSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const { country, providerConfigIds } = parsed.data;

    // Guard against cross-tenant leakage: ensure every id belongs to this org
    const owned = await prisma.smsProviderConfig.findMany({
      where: { id: { in: providerConfigIds }, organizationId: ctx.organizationId },
      select: { id: true },
    });
    if (owned.length !== providerConfigIds.length) return jsonError('FORBIDDEN', 403);

    await prisma.$transaction(async (tx) => {
      const rule = await tx.smsRoutingRule.upsert({
        where: { organizationId_country: { organizationId: ctx.organizationId, country } },
        create: { organizationId: ctx.organizationId, country },
        update: {},
      });
      await tx.smsRoutingRuleProvider.deleteMany({ where: { routingRuleId: rule.id } });
      await tx.smsRoutingRuleProvider.createMany({
        data: providerConfigIds.map((id, i) => ({
          routingRuleId: rule.id,
          providerConfigId: id,
          position: i,
        })),
      });
    });
    return NextResponse.json({ ok: true });
  });
}
