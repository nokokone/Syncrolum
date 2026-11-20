// POST /api/public/funnels/checkout — Server-side verified checkout with Order Bump & Mobile Money Upsell support
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { getRedis } from '@/lib/server/redis';
import { log } from '@/lib/server/observability/log';
import { getProvider } from '@/lib/server/payments/provider-singleton';

function getOfferType(offer: { offerType: string }): string {
  if ('type' in offer && typeof (offer as { type?: unknown }).type === 'string') {
    return (offer as { type: string }).type;
  }
  return offer.offerType;
}

function getOfferTitle(offer: { title: string }): string {
  if ('name' in offer && typeof (offer as { name?: unknown }).name === 'string') {
    return (offer as { name: string }).name;
  }
  return offer.title;
}

const CheckoutSchema = z.object({
  funnelId: z.string().min(1),
  stepId: z.string().min(1),
  mainOfferId: z.string().min(1),
  acceptOrderBump: z.boolean().default(false),
  provider: z.enum(['BICTORYS', 'STRIPE', 'MANUAL']).default('BICTORYS'),
  customer: z.object({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().email().max(200),
    phone: z.string().trim().min(3).max(40).optional().nullable(),
  }),
  sessionId: z.string().default(() => Math.random().toString(36).substring(2)),
  variant: z.enum(['A', 'B']).default('A'),
  parentOrderId: z.string().optional().nullable(),
  returnUrl: z.string().url().optional().nullable(),
});

const RATE_WINDOW_SEC = 600; // 10 min
const RATE_MAX = 60;

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

async function isRateLimited(ip: string): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  try {
    const key = `ratelimit:funnel:checkout:${ip}`;
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, RATE_WINDOW_SEC);
    }
    return count > RATE_MAX;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const ip = clientIp(req);
  if (await isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'TOO_MANY_REQUESTS', message: 'Trop de requêtes, veuillez patienter.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = CheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const {
    funnelId,
    stepId,
    mainOfferId,
    acceptOrderBump,
    provider,
    customer,
    sessionId,
    variant,
    parentOrderId,
  } = parsed.data;

  try {
    // 1. Charger l'étape, le tunnel, l'organisation et toutes les offres
    const step = await prisma.funnelStep.findUnique({
      where: { id: stepId },
      include: {
        funnel: {
          include: {
            organization: { select: { id: true, slug: true, name: true } },
          },
        },
        offers: true,
      },
    });

    if (!step || step.funnelId !== funnelId || step.funnel.status === 'ARCHIVED') {
      return NextResponse.json({ error: 'STEP_NOT_FOUND' }, { status: 404 });
    }

    // 2. Vérifier l'offre principale et l'Order Bump
    const mainOffer = step.offers.find((o) => o.id === mainOfferId);
    if (!mainOffer) {
      return NextResponse.json({ error: 'OFFER_NOT_FOUND' }, { status: 404 });
    }

    const bumpOffer = step.offers.find(
      (o) => o.offerType === 'ORDER_BUMP' || getOfferType(o) === 'ORDER_BUMP',
    );
    const hasBump = Boolean(acceptOrderBump && bumpOffer);
    const bumpAmount = hasBump && bumpOffer ? bumpOffer.priceXof : 0;

    // Calcul garanti côté serveur (anti-tampering)
    const totalAmountXof = mainOffer.priceXof + bumpAmount;

    // 3. Upsert Contact dans l'organisation
    const nameParts = customer.name.trim().split(/\s+/);
    const firstName = nameParts[0] ?? '';
    const lastName = nameParts.slice(1).join(' ') || null;

    const tagsToSet: string[] = ['funnel_buyer'];
    if (mainOffer.applyTag) tagsToSet.push(mainOffer.applyTag);
    if (hasBump && bumpOffer?.applyTag) tagsToSet.push(bumpOffer.applyTag);

    let contact = await prisma.contact.findFirst({
      where: {
        organizationId: step.funnel.organizationId,
        email: customer.email,
      },
    });

    if (contact) {
      const existingTags = Array.isArray(contact.tags) ? contact.tags : [];
      const mergedTags = Array.from(new Set([...existingTags, ...tagsToSet]));
      contact = await prisma.contact.update({
        where: { id: contact.id },
        data: {
          ...(customer.phone && !contact.phone ? { phone: customer.phone } : {}),
          ...(firstName && !contact.firstName ? { firstName } : {}),
          ...(lastName && !contact.lastName ? { lastName } : {}),
          tags: mergedTags,
        },
      });
    } else {
      contact = await prisma.contact.create({
        data: {
          organizationId: step.funnel.organizationId,
          email: customer.email,
          phone: customer.phone ?? null,
          firstName,
          lastName,
          stage: 'PROSPECT',
          source: 'FUNNEL_CHECKOUT',
          tags: tagsToSet,
        },
      });
    }

    // 4. Déterminer l'URL de redirection de succès et d'annulation
    const orgSlug = step.funnel.organization.slug;
    const funnelSlug = step.funnel.slug;

    let nextStepSlug: string | null = null;
    if (step.nextStepId) {
      const nextStep = await prisma.funnelStep.findUnique({
        where: { id: step.nextStepId },
        select: { slug: true },
      });
      nextStepSlug = nextStep?.slug ?? null;
    }

    const nonce = Math.random().toString(36).substring(2, 8);
    const gatewayRef = `${provider.toLowerCase()}_fn_${Date.now()}_${nonce}`;

    // 5. Créer l'Order et la Transaction
    const order = await prisma.order.create({
      data: {
        organizationId: step.funnel.organizationId,
        contactId: contact.id,
        parentOrderId: parentOrderId ?? null,
        funnelStepId: step.id,
        amount: totalAmountXof,
        currency: 'XOF',
        status: 'PENDING',
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone ?? null,
        provider: provider.toLowerCase(),
        providerChargeId: gatewayRef,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
        metadata: {
          funnelId: step.funnelId,
          stepId: step.id,
          mainOfferId: mainOffer.id,
          mainOfferName: getOfferTitle(mainOffer) || 'Offre',
          courseId: mainOffer.courseId ?? null,
          applyTag: mainOffer.applyTag ?? null,
          acceptOrderBump: hasBump,
          bumpOfferId: hasBump && bumpOffer ? bumpOffer.id : null,
          bumpOfferName: hasBump && bumpOffer ? getOfferTitle(bumpOffer) || 'Order Bump' : null,
          bumpCourseId: hasBump && bumpOffer ? (bumpOffer.courseId ?? null) : null,
          bumpApplyTag: hasBump && bumpOffer ? (bumpOffer.applyTag ?? null) : null,
          variant,
          sessionId,
          parentOrderId: parentOrderId ?? null,
        },
      },
    });

    await prisma.transaction.create({
      data: {
        orderId: order.id,
        gateway: provider,
        gatewayRef,
        amountCents: totalAmountXof,
        currency: 'XOF',
        status: 'PENDING',
      },
    });

    // 6. Enregistrer les événements Funnel (CHECKOUT_START & optionnellement BUMP_ACCEPT)
    await prisma.funnelEvent.create({
      data: {
        funnelId: step.funnelId,
        stepId: step.id,
        eventType: 'CHECKOUT_START',
        contactId: contact.id,
        sessionId,
        variant,
      },
    });

    if (hasBump) {
      await prisma.funnelEvent.create({
        data: {
          funnelId: step.funnelId,
          stepId: step.id,
          eventType: 'BUMP_ACCEPT',
          contactId: contact.id,
          sessionId,
          variant,
        },
      });
    }

    // Préparer les URLs de retour
    const baseOrigin = req.nextUrl.origin;
    const successUrl = nextStepSlug
      ? `${baseOrigin}/f/${orgSlug}/${funnelSlug}/${nextStepSlug}?orderId=${order.id}`
      : `${baseOrigin}/f/${orgSlug}/${funnelSlug}/merci?orderId=${order.id}`;
    const cancelUrl = `${baseOrigin}/f/${orgSlug}/${funnelSlug}/${step.slug}?orderId=${order.id}&canceled=true`;

    // 7. Initialiser la passerelle de paiement
    let checkoutUrl = '';

    if (provider === 'STRIPE') {
      const secret = process.env.STRIPE_SECRET_KEY;
      if (secret) {
        try {
          const formParams = new URLSearchParams();
          formParams.append('mode', 'payment');
          formParams.append('line_items[0][price_data][currency]', 'xof');
          formParams.append('line_items[0][price_data][unit_amount]', String(totalAmountXof));
          formParams.append(
            'line_items[0][price_data][product_data][name]',
            hasBump && bumpOffer ? `${mainOffer.title} + ${bumpOffer.title}` : mainOffer.title,
          );
          formParams.append('line_items[0][quantity]', '1');
          formParams.append('customer_email', customer.email);
          formParams.append('client_reference_id', order.id);
          formParams.append('metadata[orderId]', order.id);
          formParams.append('metadata[funnelId]', step.funnelId);
          formParams.append('metadata[stepId]', step.id);
          formParams.append('metadata[organizationId]', step.funnel.organizationId);
          formParams.append('metadata[contactId]', contact.id);
          formParams.append('success_url', successUrl);
          formParams.append('cancel_url', cancelUrl);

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
            await prisma.transaction.updateMany({
              where: { orderId: order.id },
              data: { gatewayRef: stripeData.id },
            });
            await prisma.order.update({
              where: { id: order.id },
              data: { providerChargeId: stripeData.id, paymentUrl: stripeData.url },
            });
          }
        } catch (err) {
          log.error('stripe.funnel_checkout_exception', {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      if (!checkoutUrl) {
        checkoutUrl = `${baseOrigin}/checkout/pay?orderId=${order.id}&gateway=STRIPE`;
        await prisma.order.update({
          where: { id: order.id },
          data: { paymentUrl: checkoutUrl },
        });
      }
    } else if (provider === 'BICTORYS') {
      try {
        const p = getProvider();
        const charge = await p.charge({
          amount: totalAmountXof,
          currency: 'XOF',
          customer: {
            name: customer.name,
            email: customer.email,
            ...(customer.phone ? { phone: customer.phone } : {}),
          },
          externalRef: order.id,
          successUrl,
          failureUrl: cancelUrl,
          metadata: {
            orderId: order.id,
            funnelId: step.funnelId,
            stepId: step.id,
            organizationId: step.funnel.organizationId,
          },
        });

        if (charge.paymentUrl) {
          checkoutUrl = charge.paymentUrl;
          await prisma.transaction.updateMany({
            where: { orderId: order.id },
            data: { gatewayRef: charge.providerChargeId },
          });
          await prisma.order.update({
            where: { id: order.id },
            data: { providerChargeId: charge.providerChargeId, paymentUrl: charge.paymentUrl },
          });
        }
      } catch (err) {
        log.warn('bictorys.funnel_checkout_failed', {
          error: err instanceof Error ? err.message : String(err),
        });
      }

      if (!checkoutUrl) {
        checkoutUrl = `${baseOrigin}/checkout/pay?orderId=${order.id}&gateway=BICTORYS`;
        await prisma.order.update({
          where: { id: order.id },
          data: { paymentUrl: checkoutUrl },
        });
      }
    } else {
      // MANUAL ou mode Test
      checkoutUrl = `${baseOrigin}/checkout/pay?orderId=${order.id}&gateway=MANUAL`;
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentUrl: checkoutUrl },
      });
    }

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      amountXof: totalAmountXof,
      hasBump,
      checkoutUrl,
      nextStepUrl: successUrl,
    });
  } catch (error) {
    log.error('funnel.checkout_unexpected_error', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
