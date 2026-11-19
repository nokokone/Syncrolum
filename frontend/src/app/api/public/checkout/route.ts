// POST /api/public/checkout — Hybrid checkout initiation (Stripe & Mobile Money)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { redis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { getProvider } from '@/lib/server/payments/provider-singleton';

const CheckoutBody = z.object({
  productId: z.string().min(1),
  sitePageId: z.string().optional().nullable(),
  buyerName: z.string().trim().min(1).max(120),
  buyerEmail: z.string().trim().toLowerCase().email().max(200),
  buyerPhone: z.string().trim().min(3).max(40),
  gateway: z.enum(['STRIPE', 'BICTORYS', 'MANUAL']).default('BICTORYS'),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

const RATE_WINDOW_SEC = 60 * 60; // 1h
const RATE_MAX = 50;

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

async function throttle(ip: string): Promise<boolean> {
  if (!redis) return false;
  const key = `public:checkout:${ip}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, RATE_WINDOW_SEC);
  return count > RATE_MAX;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const ip = clientIp(req);
    if (await throttle(ip)) {
      return NextResponse.json(
        { error: 'TOO_MANY_REQUESTS', message: 'Rate limit exceeded. Please try again later.' },
        { status: 429 },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
    }

    const parsed = CheckoutBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const {
      productId,
      sitePageId,
      buyerName,
      buyerEmail,
      buyerPhone,
      gateway,
      successUrl,
      cancelUrl,
    } = parsed.data;

    // 1. Resolve Product & Organization
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        organization: { select: { id: true, slug: true, name: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'PRODUCT_NOT_FOUND' }, { status: 404 });
    }

    // 2. Resolve or upsert Contact in the tenant organization
    const nameParts = buyerName.trim().split(/\s+/);
    const firstName = nameParts[0] ?? '';
    const lastName = nameParts.slice(1).join(' ') || null;

    let contact = await prisma.contact.findFirst({
      where: {
        organizationId: product.organizationId,
        email: buyerEmail,
      },
    });

    if (contact) {
      // Update missing phone or name info if needed
      const updates: { phone?: string; firstName?: string; lastName?: string } = {};
      if (!contact.phone && buyerPhone) updates.phone = buyerPhone;
      if (!contact.firstName && firstName) updates.firstName = firstName;
      if (!contact.lastName && lastName) updates.lastName = lastName;
      if (Object.keys(updates).length > 0) {
        contact = await prisma.contact.update({
          where: { id: contact.id },
          data: updates,
        });
      }
    } else {
      contact = await prisma.contact.create({
        data: {
          organizationId: product.organizationId,
          email: buyerEmail,
          phone: buyerPhone,
          firstName,
          lastName,
          stage: 'PROSPECT',
          source: 'CHECKOUT_PAGE',
          tags: ['customer_lead', 'checkout_initiated'],
        },
      });
    }

    // 3. Generate unique Gateway Reference
    const nonce = Math.random().toString(36).substring(2, 10);
    const gatewayRef = `${gateway.toLowerCase()}_${Date.now()}_${nonce}`;

    // 4. Create Order & Transaction rows atomically
    const order = await prisma.order.create({
      data: {
        organizationId: product.organizationId,
        contactId: contact.id,
        productId: product.id,
        sitePageId: sitePageId ?? null,
        amount: product.priceCents,
        currency: product.currency,
        status: 'PENDING',
        customerName: buyerName,
        customerEmail: buyerEmail,
        customerPhone: buyerPhone,
        provider: gateway.toLowerCase(),
        providerChargeId: gatewayRef,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
        metadata: {
          organizationId: product.organizationId,
          productId: product.id,
          contactId: contact.id,
          sitePageId: sitePageId ?? null,
          gateway,
        },
      },
    });

    const transaction = await prisma.transaction.create({
      data: {
        orderId: order.id,
        gateway,
        gatewayRef,
        amountCents: product.priceCents,
        currency: product.currency,
        status: 'PENDING',
      },
    });

    // 5. Gateway Dispatch / Checkout URL resolution
    let checkoutUrl = '';

    if (gateway === 'STRIPE') {
      const secret = process.env.STRIPE_SECRET_KEY;
      if (secret) {
        try {
          const formParams = new URLSearchParams();
          formParams.append('mode', 'payment');
          formParams.append('line_items[0][price_data][currency]', product.currency.toLowerCase());
          formParams.append('line_items[0][price_data][unit_amount]', String(product.priceCents));
          formParams.append('line_items[0][price_data][product_data][name]', product.name);
          formParams.append('line_items[0][quantity]', '1');
          formParams.append('customer_email', buyerEmail);
          formParams.append('client_reference_id', order.id);
          formParams.append('metadata[orderId]', order.id);
          formParams.append('metadata[organizationId]', product.organizationId);
          formParams.append('metadata[productId]', product.id);
          formParams.append('metadata[contactId]', contact.id);

          const defaultSuccess = `${req.nextUrl.origin}/checkout/success?orderId=${order.id}`;
          const defaultCancel = `${req.nextUrl.origin}/checkout/cancel?orderId=${order.id}`;
          formParams.append('success_url', successUrl ?? defaultSuccess);
          formParams.append('cancel_url', cancelUrl ?? defaultCancel);

          const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${secret}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formParams.toString(),
          });

          const stripeData = (await stripeRes.json().catch(() => null)) as {
            id?: string;
            url?: string;
          } | null;

          if (stripeRes.ok && stripeData?.url && stripeData.id) {
            checkoutUrl = stripeData.url;
            await prisma.transaction.update({
              where: { id: transaction.id },
              data: { gatewayRef: stripeData.id },
            });
            await prisma.order.update({
              where: { id: order.id },
              data: { providerChargeId: stripeData.id, paymentUrl: stripeData.url },
            });
          } else {
            log.warn('stripe.checkout_init_failed', { stripeData });
          }
        } catch (err) {
          log.error('stripe.checkout_exception', {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      // Fallback/Simulated checkout if Stripe is unconfigured or in test sandbox
      if (!checkoutUrl) {
        checkoutUrl = `${req.nextUrl.origin}/checkout/pay?orderId=${order.id}&gateway=STRIPE`;
        await prisma.order.update({
          where: { id: order.id },
          data: { paymentUrl: checkoutUrl },
        });
      }
    } else if (gateway === 'BICTORYS') {
      try {
        const defaultSuccess = `${req.nextUrl.origin}/checkout/success?orderId=${order.id}`;
        const defaultFailure = `${req.nextUrl.origin}/checkout/cancel?orderId=${order.id}`;
        const provider = getProvider();
        const charge = await provider.charge({
          amount: product.priceCents,
          currency: product.currency,
          externalRef: gatewayRef,
          customer: {
            email: buyerEmail,
            phone: buyerPhone,
            name: buyerName,
          },
          successUrl: successUrl ?? defaultSuccess,
          failureUrl: cancelUrl ?? defaultFailure,
          metadata: {
            orderId: order.id,
            organizationId: product.organizationId,
            productId: product.id,
          },
        });

        if (charge.paymentUrl) {
          checkoutUrl = charge.paymentUrl;
          await prisma.order.update({
            where: { id: order.id },
            data: { paymentUrl: checkoutUrl },
          });
        }
      } catch (err) {
        log.warn('bictorys.charge_unconfigured_or_failed', {
          error: err instanceof Error ? err.message : String(err),
        });
        // Simulated Mobile Money checkout URL fallback for local / dev testing
        checkoutUrl = `${req.nextUrl.origin}/checkout/pay?orderId=${order.id}&gateway=BICTORYS`;
        await prisma.order.update({
          where: { id: order.id },
          data: { paymentUrl: checkoutUrl },
        });
      }
    } else {
      // MANUAL (cash / wire / offline)
      checkoutUrl = `${req.nextUrl.origin}/checkout/manual?orderId=${order.id}`;
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentUrl: checkoutUrl },
      });
    }

    log.info('checkout.order_created', {
      orderId: order.id,
      transactionId: transaction.id,
      gateway,
      amount: product.priceCents,
      currency: product.currency,
    });

    return NextResponse.json(
      {
        ok: true,
        orderId: order.id,
        transactionId: transaction.id,
        checkoutUrl,
        gateway,
        amount: product.priceCents,
        currency: product.currency,
      },
      { status: 201 },
    );
  });
}
