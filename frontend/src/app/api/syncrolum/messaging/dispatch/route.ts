import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { dispatchSmartMessage } from '@/lib/syncrolum/messaging/smart-router';

export const runtime = 'nodejs';

const DispatchSchema = z.object({
  contactId: z.string().optional(),
  recipientPhone: z.string().min(6).max(25),
  requestedChannel: z.enum(['AUTO', 'WHATSAPP', 'SMS', 'EMAIL']).default('AUTO'),
  body: z.string().min(1).max(2000),
});

export async function POST(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;

    const body = await req.json().catch(() => null);
    const parsed = DispatchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { contactId, recipientPhone, requestedChannel, body: messageBody } = parsed.data;

    const result = await dispatchSmartMessage({
      organizationId: ctx.organizationId,
      contactId,
      recipientPhone,
      requestedChannel,
      body: messageBody,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: result.reason,
          error: result.error,
          fallbackCount: result.fallbackCount,
          attempts: result.attempts,
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      ok: true,
      logId: result.logId,
      resolvedChannel: result.resolvedChannel,
      providerUsed: result.providerUsed,
      fallbackCount: result.fallbackCount,
      billedXof: result.billedXof,
      attempts: result.attempts,
    });
  });
}
