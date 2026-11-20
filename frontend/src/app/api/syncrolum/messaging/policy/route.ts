import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { getOrCreateRoutingPolicy } from '@/lib/syncrolum/messaging/smart-router';

export const runtime = 'nodejs';

const UpdatePolicySchema = z.object({
  channelOrder: z
    .array(z.enum(['WHATSAPP', 'SMS', 'EMAIL', 'RCS']))
    .min(1)
    .max(4),
  fallbackDelayS: z.number().int().min(5).max(300).default(30),
  optimizeFor: z.enum(['COST', 'DELIVERABILITY']).default('COST'),
});

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const policy = await getOrCreateRoutingPolicy(ctx.organizationId);

    return NextResponse.json({
      policy: {
        id: policy.id,
        organizationId: policy.organizationId,
        channelOrder: policy.channelOrder,
        fallbackDelayS: policy.fallbackDelayS,
        optimizeFor: policy.optimizeFor,
        createdAt: policy.createdAt.toISOString(),
        updatedAt: policy.updatedAt.toISOString(),
      },
    });
  });
}

export async function PUT(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json().catch(() => null);
    const parsed = UpdatePolicySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { channelOrder, fallbackDelayS, optimizeFor } = parsed.data;

    const updated = await prisma.messagingRoutingPolicy.upsert({
      where: { organizationId: ctx.organizationId },
      create: {
        organizationId: ctx.organizationId,
        channelOrder,
        fallbackDelayS,
        optimizeFor,
      },
      update: {
        channelOrder,
        fallbackDelayS,
        optimizeFor,
      },
    });

    return NextResponse.json({
      ok: true,
      policy: {
        id: updated.id,
        organizationId: updated.organizationId,
        channelOrder: updated.channelOrder,
        fallbackDelayS: updated.fallbackDelayS,
        optimizeFor: updated.optimizeFor,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  });
}
