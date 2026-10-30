import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { requireProvider } from '@/lib/syncrolum/sms/registry';
import { decryptCredentials } from '@/lib/syncrolum/sms/crypto';
import { normalizeE164 } from '@/lib/syncrolum/sms/country';
import { SmsProviderError } from '@/lib/syncrolum/sms/types';

export const runtime = 'nodejs';

const Schema = z.object({
  to: z.string().min(6).max(20),
  body: z.string().min(1).max(480),
});

/** Send a direct test SMS through this specific provider config (bypasses routing). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    const { id } = await params;
    const config = await prisma.smsProviderConfig.findFirst({
      where: { id, organizationId: ctx.organizationId },
    });
    if (!config) return jsonError('NOT_FOUND', 404);

    const parsed = Schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const to = normalizeE164(parsed.data.to);
    if (!to) return jsonError('INVALID_NUMBER', 400);

    try {
      const provider = requireProvider(config.providerKey);
      const credentials = decryptCredentials(config.credentialsEnc);
      const result = await provider.send({
        to,
        body: parsed.data.body,
        from: config.fromAddress,
        credentials,
      });
      await prisma.smsProviderConfig.update({
        where: { id },
        data: { totalSent: { increment: 1 }, lastSendAt: new Date() },
      });
      await prisma.smsMessageLog.create({
        data: {
          organizationId: ctx.organizationId,
          providerConfigId: id,
          toNumber: to,
          fromNumber: config.fromAddress,
          body: parsed.data.body,
          status: 'SENT',
          providerMessageId: result.providerMessageId,
          attempts: 1,
        },
      });
      return NextResponse.json({ ok: true, providerMessageId: result.providerMessageId });
    } catch (err) {
      const msg = err instanceof SmsProviderError ? err.message : (err as Error).message;
      await prisma.smsProviderConfig.update({
        where: { id },
        data: {
          totalFailed: { increment: 1 },
          lastErrorAt: new Date(),
          lastErrorMessage: msg.slice(0, 500),
        },
      });
      await prisma.smsMessageLog.create({
        data: {
          organizationId: ctx.organizationId,
          providerConfigId: id,
          toNumber: to,
          fromNumber: config.fromAddress,
          body: parsed.data.body,
          status: 'FAILED',
          attempts: 1,
          errorMessage: msg,
        },
      });
      return NextResponse.json(
        { ok: false, error: 'PROVIDER_ERROR', message: msg },
        { status: 502 },
      );
    }
  });
}
