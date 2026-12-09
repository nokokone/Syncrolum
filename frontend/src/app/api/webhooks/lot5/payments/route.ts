// Webhook dédié de réception des événements de paiement Mobile Money
// (Wave, Orange, MTN, Moov) pour le module santé lot5.
//
// Avant (C-03) : ce chemin réexportait la route authentifiée
// /api/clinical/payments, demandant un cookie utilisateur à un callback de
// provider — intégration cassée et, combiné à C-01, bypass trivial
// (Cookie: syncrolum-token=x acceptait n'importe quoi).
//
// Après : handler autonome avec :
//   1. lecture raw-body via arrayBuffer AVANT tout parse (HMAC-proof)
//   2. vérification HMAC-SHA256 contre LOT5_PAYMENT_WEBHOOK_SECRET,
//      fail-closed en production
//   3. parse zod → délégation à processClinicalPaymentEvent (idempotent
//      par (locationId, transactionRef) via upsert Prisma).
//
// Ref : .planning/AUDIT_SECURITE.md §2 (C-03).

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { paymentEventSchema, processClinicalPaymentEvent } from '@/lib/clinical/payments-processor';
import { resolveLocation, serializeBigInt } from '@/lib/clinical/api-helpers';
import { log } from '@/lib/server/observability/log';
import { captureRouteError } from '@/lib/server/sentry';
import { emitMetric } from '@/lib/server/metrics';

const SIGNATURE_HEADER = process.env.LOT5_PAYMENT_WEBHOOK_SIG_HEADER || 'x-webhook-signature';

function verifyPaymentSignature(
  rawBody: Buffer,
  signatureHeader: string | null,
): { ok: true } | { ok: false; reason: string } {
  const secret = process.env.LOT5_PAYMENT_WEBHOOK_SECRET;

  if (!secret) {
    // Fail-closed en prod : refuser faute de secret. En dev/test, mode
    // permissif explicite via LOT5_PAYMENT_WEBHOOK_PERMISSIVE=1.
    if (process.env.NODE_ENV === 'production') {
      log.error('lot5.payments.webhook misconfigured: LOT5_PAYMENT_WEBHOOK_SECRET missing in prod');
      return { ok: false, reason: 'WEBHOOK_SECRET_NOT_CONFIGURED' };
    }
    if (process.env.LOT5_PAYMENT_WEBHOOK_PERMISSIVE === '1') {
      log.warn('lot5.payments.webhook permissive mode (LOT5_PAYMENT_WEBHOOK_PERMISSIVE=1)');
      return { ok: true };
    }
    return { ok: false, reason: 'WEBHOOK_SECRET_NOT_CONFIGURED' };
  }

  if (!signatureHeader) {
    return { ok: false, reason: 'MISSING_SIGNATURE' };
  }

  const provided = signatureHeader.startsWith('sha256=')
    ? signatureHeader.slice('sha256='.length)
    : signatureHeader;

  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  if (provided.length !== expected.length) {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }
  try {
    const a = Buffer.from(provided, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return { ok: false, reason: 'INVALID_SIGNATURE' };
    }
  } catch {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }
  return { ok: true };
}

export async function POST(req: NextRequest) {
  // 1. Raw body lu UNE fois avant tout parse (HMAC-proof).
  let rawBody: Buffer;
  try {
    const ab = await req.arrayBuffer();
    rawBody = Buffer.from(ab);
  } catch (err) {
    log.error('lot5.payments.webhook: raw body read failed', { error: String(err) });
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_PAYLOAD', message: 'Corps illisible.' } },
      { status: 400 },
    );
  }

  // 2. HMAC.
  const sigCheck = verifyPaymentSignature(rawBody, req.headers.get(SIGNATURE_HEADER));
  if (!sigCheck.ok) {
    log.warn('lot5.payments.webhook signature rejected', { reason: sigCheck.reason });
    return NextResponse.json(
      { success: false, error: { code: sigCheck.reason, message: 'Signature invalide.' } },
      { status: 401 },
    );
  }

  // 3. Parse JSON (bytes déjà hachés).
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'JSON invalide.' } },
      { status: 400 },
    );
  }

  const validation = paymentEventSchema.safeParse(parsed);
  if (!validation.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: validation.error.issues
            .map((i) => `${i.path.join('.')}: ${i.message}`)
            .join('; '),
        },
      },
      { status: 400 },
    );
  }

  // 4. Résolution location (via header `x-location-id` ou fallback).
  const location = await resolveLocation(req);
  if (!location) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'LOCATION_NOT_FOUND', message: 'Sous-compte introuvable.' },
      },
      { status: 404 },
    );
  }

  // 5. Traitement idempotent (upsert par (locationId, transactionRef)).
  try {
    const result = await processClinicalPaymentEvent(validation.data, location);
    // V5 §F-S7 — webhook outcome metric.
    emitMetric('webhook.verified', 1, { provider: 'lot5' });
    return NextResponse.json({ success: true, data: serializeBigInt(result) });
  } catch (err) {
    log.error('lot5.payments.webhook.processing_failed', {
      transactionRef: validation.data.transactionRef,
      error: err instanceof Error ? err.message : String(err),
    });
    captureRouteError(err, {
      route: 'POST /api/webhooks/lot5/payments',
      provider: 'lot5',
      transactionRef: validation.data.transactionRef,
    });
    return NextResponse.json(
      { success: false, error: { code: 'PROCESSING_FAILED', message: 'Traitement échoué.' } },
      { status: 500 },
    );
  }
}
