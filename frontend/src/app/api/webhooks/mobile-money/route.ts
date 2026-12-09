/**
 * POST /api/webhooks/mobile-money — Multi-aggregator Mobile Money Webhook Consumer.
 *
 * Listens for asynchronous payment confirmations across African gateways:
 *   - Bictorys (Wave, Orange Money, Free Money)
 *   - Paystack (Mobile Money / Cards)
 *   - SasPay / Wave Direct
 *
 * Security & Reliability ("La Voûte"):
 *   - runtime = 'nodejs' + dynamic = 'force-dynamic'
 *   - Raw body read via arrayBuffer before any parse (HMAC integrity)
 *   - Cryptographic signature check:
 *       * HMAC-SHA512 (Paystack: `x-paystack-signature` / generic: `x-signature`)
 *       * HMAC-SHA256 (Bictorys/Wave: `x-webhook-signature` / `x-hub-signature-256`)
 *       * Secret token header (`x-secret-key`)
 *   - Optional incoming IP filtering (via MOBILE_MONEY_ALLOWED_IPS)
 *   - Idempotency via WebhookLog in a Serializable transaction
 *   - Atomically updates Transaction to SUCCESS / Order to PAID / Contact to CUSTOMER
 *   - Wakes up the DAG Workflows engine via fireAutomations('ORDER_COMPLETED')
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { captureRouteError } from '@/lib/server/sentry';
import { emitMetric } from '@/lib/server/metrics';
import {
  processOrderPaymentSuccess,
  processOrderPaymentFailure,
} from '@/lib/syncrolum/payments/orders';
import { Prisma } from '@prisma/client';

function verifyMobileMoneySignature(
  rawBuf: Buffer,
  headers: Headers,
  secret: string,
): { ok: boolean; reason?: string } {
  if (process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1') {
    if (process.env.NODE_ENV === 'production') {
      return { ok: false, reason: 'BYPASS_FORBIDDEN_IN_PROD' };
    }
    return { ok: true };
  }

  // 1. Simple secret key header check
  const secretKeyHeader = headers.get('x-secret-key');
  if (secretKeyHeader) {
    const a = Buffer.from(secretKeyHeader);
    const b = Buffer.from(secret);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      return { ok: true };
    }
  }

  // 2. Paystack / SHA-512 signature check
  const sig512 = headers.get('x-paystack-signature') || headers.get('x-signature-sha512');
  if (sig512) {
    const computed = createHmac('sha512', secret).update(rawBuf).digest('hex');
    const a = Buffer.from(computed);
    const b = Buffer.from(sig512);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      return { ok: true };
    }
    return { ok: false, reason: 'HMAC-SHA512 mismatch' };
  }

  // 3. Generic HMAC-SHA256 signature check (Bictorys / Wave)
  const sig256 =
    headers.get('x-webhook-signature') ||
    headers.get('x-signature') ||
    headers.get('x-hub-signature-256');

  if (sig256) {
    const computed = createHmac('sha256', secret).update(rawBuf).digest('hex');
    const cleanSig = sig256.replace(/^sha256=/, '');
    const a = Buffer.from(computed);
    const b = Buffer.from(cleanSig);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      return { ok: true };
    }
    return { ok: false, reason: 'HMAC-SHA256 mismatch' };
  }

  return { ok: false, reason: 'No recognized signature header found' };
}

function verifyAllowedIp(req: NextRequest): boolean {
  const allowed = process.env.MOBILE_MONEY_ALLOWED_IPS;
  if (!allowed) return true; // not restricted

  const allowedList = allowed.split(',').map((s) => s.trim());
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  return allowedList.includes(clientIp);
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // 1. IP whitelist enforcement
    if (!verifyAllowedIp(req)) {
      log.warn('mobile_money.webhook.forbidden_ip', {
        ip: req.headers.get('x-forwarded-for'),
      });
      return NextResponse.json({ error: 'FORBIDDEN_IP' }, { status: 403 });
    }

    // 2. Raw body read for cryptographic HMAC verification
    const rawBuf = Buffer.from(await req.arrayBuffer());
    const secret =
      process.env.MOBILE_MONEY_WEBHOOK_SECRET ||
      process.env.BICTORYS_WEBHOOK_SECRET ||
      process.env.PAYSTACK_SECRET_KEY ||
      '';

    if (!secret && process.env.SMOKE_BYPASS_WEBHOOK_VERIFY !== '1') {
      log.error('mobile_money.webhook.secret_not_configured', {});
      return NextResponse.json({ error: 'WEBHOOK_SECRET_NOT_CONFIGURED' }, { status: 500 });
    }

    const verified = verifyMobileMoneySignature(rawBuf, req.headers, secret);
    if (!verified.ok) {
      log.warn('mobile_money.webhook.invalid_signature', { reason: verified.reason });
      return NextResponse.json(
        { error: 'INVALID_SIGNATURE', reason: verified.reason },
        { status: 401 },
      );
    }

    // 3. Safe JSON parse
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
    }

    // Extract common fields across Paystack, Bictorys, Wave
    const dataObj = (
      payload.data && typeof payload.data === 'object' ? payload.data : payload
    ) as Record<string, unknown>;

    const eventType = String(payload.event || payload.type || payload.status || 'payment.success');
    const externalRef = String(
      dataObj.reference || dataObj.charge_id || dataObj.chargeId || dataObj.id || payload.id || '',
    );

    const metadata = (
      dataObj.metadata && typeof dataObj.metadata === 'object' ? dataObj.metadata : {}
    ) as Record<string, unknown>;

    const orderId = String(metadata.orderId || metadata.order_id || '') || undefined;
    const paymentMethod = String(
      dataObj.channel || dataObj.payment_method || dataObj.operator || 'MOBILE_MONEY',
    );

    if (!externalRef && !orderId) {
      return NextResponse.json({ error: 'MISSING_TRANSACTION_IDENTIFIER' }, { status: 400 });
    }

    const webhookId = `mm_${externalRef || orderId}_${Date.now()}`;

    // 4. Atomic and idempotent execution
    try {
      await prisma.$transaction(
        async (tx) => {
          // Idempotency log
          await tx.webhookLog.create({
            data: {
              provider: 'mobile-money',
              externalId: externalRef || webhookId,
              eventType,
              payload: payload as unknown as Prisma.InputJsonValue,
              processedAt: new Date(),
            },
          });

          const isSuccess =
            eventType === 'charge.success' ||
            eventType === 'payment.success' ||
            eventType === 'succeeded' ||
            eventType === 'SUCCESS' ||
            dataObj.status === 'success' ||
            dataObj.status === 'succeeded';

          if (isSuccess) {
            log.info('mobile_money.payment_success', { externalRef, orderId, paymentMethod });
            await processOrderPaymentSuccess(tx, {
              gatewayRef: externalRef || undefined,
              orderId,
              paymentMethod,
            });
          } else {
            log.warn('mobile_money.payment_failed', { externalRef, orderId, eventType });
            await processOrderPaymentFailure(tx, {
              gatewayRef: externalRef || undefined,
              orderId,
              errorMessage: String(dataObj.gateway_response || dataObj.message || 'Payment failed'),
            });
          }
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (err) {
      // P-01 / P-02: P2002 = duplicate constraint violation (replay collision) → acknowledge success
      if (
        (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') ||
        (err as { code?: string })?.code === 'P2002'
      ) {
        log.info('mobile_money.webhook.replay', { externalRef });
        return NextResponse.json({ ok: true, replay: true });
      }
      const msg = err instanceof Error ? err.message : String(err);
      log.error('mobile_money.webhook.processing_failed', { externalRef, error: msg });
      captureRouteError(err, {
        route: 'POST /api/webhooks/mobile-money',
        provider: 'mobile-money',
        externalRef,
      });
      return NextResponse.json({ error: 'PROCESSING_FAILED' }, { status: 500 });
    }

    // V5 §F-S7 — webhook outcome metric.
    emitMetric('webhook.verified', 1, { provider: 'mobile-money' });
    return NextResponse.json({ ok: true });
  });
}
