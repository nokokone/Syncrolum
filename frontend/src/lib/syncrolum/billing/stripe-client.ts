/**
 * Minimal fetch-based Stripe client — we deliberately avoid the `stripe` npm
 * package (adds megabytes of CJS) and talk to the REST API directly. Three
 * operations are needed for agency billing:
 *   - create a Checkout session (sends the user to Stripe-hosted checkout)
 *   - create a Billing Portal session (sends the user to Stripe-hosted
 *     subscription management)
 *   - verify a webhook signature (same scheme as `stripe.webhooks.constructEvent`)
 *
 * All functions require STRIPE_SECRET_KEY. Signature verification requires
 * STRIPE_WEBHOOK_SECRET.
 */
import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { STARTER_SUBACCOUNT_LIMIT, subAccountQuotaFor } from '@/lib/plans/entitlements';

const API = 'https://api.stripe.com';

function headers(secret: string): HeadersInit {
  return {
    Authorization: `Bearer ${secret}`,
    'Content-Type': 'application/x-www-form-urlencoded',
    'Stripe-Version': '2024-06-20',
  };
}

export function stripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY;
}

/**
 * Offres Stripe de la facturation agence. Le quota de sous-comptes est
 * dérivé de la matrice d'entitlements (source unique de vérité) : la
 * 1re offre = Starter, la 2e = Unlimited / Growth, la 3e = Scale / SaaS Pro.
 */
export const AGENCY_PLANS: Array<{
  slug: 'AGENCY_STARTER' | 'AGENCY_GROWTH' | 'AGENCY_UNLIMITED';
  label: string;
  subAccountQuota: number;
  priceEnvVar: string;
  tagline: string;
}> = [
  {
    slug: 'AGENCY_STARTER',
    label: 'Starter',
    subAccountQuota: subAccountQuotaFor('starter'),
    priceEnvVar: 'STRIPE_AGENCY_PRICE_STARTER',
    tagline: `Jusqu’à ${STARTER_SUBACCOUNT_LIMIT} sous-comptes. Idéal pour lancer votre agence.`,
  },
  {
    slug: 'AGENCY_GROWTH',
    label: 'Unlimited / Growth',
    subAccountQuota: subAccountQuotaFor('growth'),
    priceEnvVar: 'STRIPE_AGENCY_PRICE_GROWTH',
    tagline: 'Tout le plan Starter + sous-comptes illimités, API et domaines personnalisés.',
  },
  {
    slug: 'AGENCY_UNLIMITED',
    label: 'Scale / SaaS Pro',
    subAccountQuota: subAccountQuotaFor('agency'),
    priceEnvVar: 'STRIPE_AGENCY_PRICE_UNLIMITED',
    tagline: 'Tout le plan Unlimited / Growth + refacturation des sous-comptes.',
  },
];

export function planFromPriceId(priceId: string): (typeof AGENCY_PLANS)[number] | null {
  for (const plan of AGENCY_PLANS) {
    if (process.env[plan.priceEnvVar] === priceId) return plan;
  }
  return null;
}

type FormBody = Record<string, string | number | undefined | null>;
function form(body: FormBody): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(body)) {
    if (v === undefined || v === null) continue;
    u.append(k, String(v));
  }
  return u.toString();
}

/** Create a Checkout session for the agency subscription signup/upgrade flow. */
export async function createCheckoutSession(input: {
  priceId: string;
  organizationId: string;
  customerId?: string | null;
  customerEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
  trialDays?: number;
}): Promise<{ ok: true; url: string; id: string } | { ok: false; error: string }> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return { ok: false, error: 'STRIPE_NOT_CONFIGURED' };

  const body: FormBody = {
    mode: 'subscription',
    'line_items[0][price]': input.priceId,
    'line_items[0][quantity]': 1,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    'metadata[organizationId]': input.organizationId,
    'subscription_data[metadata][organizationId]': input.organizationId,
    client_reference_id: input.organizationId,
    allow_promotion_codes: 'true',
  };
  if (input.customerId) body.customer = input.customerId;
  else if (input.customerEmail) body.customer_email = input.customerEmail;
  if (input.trialDays && input.trialDays > 0) {
    body['subscription_data[trial_period_days]'] = input.trialDays;
  }

  const res = await fetch(`${API}/v1/checkout/sessions`, {
    method: 'POST',
    headers: headers(secret),
    body: form(body),
  });
  const data = (await res.json().catch(() => null)) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  } | null;
  if (!res.ok || !data?.url || !data.id) {
    return { ok: false, error: data?.error?.message ?? `Stripe HTTP ${res.status}` };
  }
  return { ok: true, url: data.url, id: data.id };
}

/** Create a Billing Portal session for subscription management. */
export async function createPortalSession(input: {
  customerId: string;
  returnUrl: string;
}): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return { ok: false, error: 'STRIPE_NOT_CONFIGURED' };

  const res = await fetch(`${API}/v1/billing_portal/sessions`, {
    method: 'POST',
    headers: headers(secret),
    body: form({ customer: input.customerId, return_url: input.returnUrl }),
  });
  const data = (await res.json().catch(() => null)) as {
    url?: string;
    error?: { message?: string };
  } | null;
  if (!res.ok || !data?.url) {
    return { ok: false, error: data?.error?.message ?? `Stripe HTTP ${res.status}` };
  }
  return { ok: true, url: data.url };
}

/**
 * Verify a Stripe webhook signature. Mirrors the behavior of
 * stripe.webhooks.constructEvent: parses the `Stripe-Signature` header
 * (format `t=<ts>,v1=<sig>,...`), recomputes HMAC-SHA256 over
 * `${t}.${payload}` with STRIPE_WEBHOOK_SECRET, and compares in constant
 * time. Rejects signatures older than `toleranceSeconds` (default 5min).
 */
export function verifyStripeSignature(
  rawBody: string | Buffer,
  signatureHeader: string | null,
  toleranceSeconds = 300,
  secret: string | undefined = process.env.STRIPE_WEBHOOK_SECRET,
): { ok: true; timestamp: number } | { ok: false; error: string } {
  if (!secret) return { ok: false, error: 'STRIPE_WEBHOOK_SECRET not set' };
  if (!signatureHeader) return { ok: false, error: 'missing signature header' };

  const parts = signatureHeader.split(',').map((p) => p.trim());
  let timestamp: number | null = null;
  const v1Sigs: string[] = [];
  for (const part of parts) {
    const [k, v] = part.split('=', 2);
    if (!k || !v) continue;
    if (k === 't') timestamp = Number(v);
    else if (k === 'v1') v1Sigs.push(v);
  }
  if (!timestamp || v1Sigs.length === 0) {
    return { ok: false, error: 'malformed signature header' };
  }
  const age = Math.floor(Date.now() / 1000) - timestamp;
  if (age > toleranceSeconds) return { ok: false, error: 'timestamp too old' };

  const payloadStr = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
  const expected = createHmac('sha256', secret)
    .update(`${timestamp}.${payloadStr}`, 'utf8')
    .digest('hex');

  for (const sig of v1Sigs) {
    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length === expBuf.length && timingSafeEqual(sigBuf, expBuf)) {
      return { ok: true, timestamp };
    }
  }
  return { ok: false, error: 'signature mismatch' };
}
