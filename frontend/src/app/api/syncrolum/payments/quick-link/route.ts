// POST /api/syncrolum/payments/quick-link — Lien de paiement rapide (Bictorys / Stripe)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import { getProvider, breaker } from '@/lib/server/payments/provider-singleton';

const CreateQuickLinkSchema = z.object({
  title: z.string().trim().min(2).max(120),
  amountXof: z.number().int().min(100).max(10_000_000),
  contactId: z.string().uuid().optional(),
  customerName: z.string().trim().min(2).max(120).optional(),
  customerPhone: z.string().trim().min(6).max(30).optional(),
  customerEmail: z.string().email().optional().or(z.literal('')),
  provider: z.enum(['BICTORYS', 'STRIPE']).default('BICTORYS'),
});

const ORDER_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24h

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // 1. Auth multi-tenant & vérification CSRF
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    // 2. Validation du payload JSON
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = CreateQuickLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Données de paiement invalides.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    let customerName = parsed.data.customerName;
    let customerPhone = parsed.data.customerPhone;
    let customerEmail = parsed.data.customerEmail || undefined;

    // 3. Résolution optionnelle du Contact CRM scopé sur l'organisation
    if (parsed.data.contactId) {
      const contact = await prisma.contact.findFirst({
        where: {
          id: parsed.data.contactId,
          organizationId: auth.organizationId,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
        },
      });

      if (!contact) {
        return NextResponse.json(
          {
            error: 'CONTACT_NOT_FOUND',
            message: 'Le contact spécifié est introuvable dans cette organisation.',
          },
          { status: 404 },
        );
      }

      if (!customerName) {
        const full = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
        if (full) customerName = full;
      }
      if (!customerPhone && contact.phone) customerPhone = contact.phone;
      if (!customerEmail && contact.email) customerEmail = contact.email;
    }

    const publicUrl =
      process.env.NEXT_PUBLIC_APP_URL || process.env.PUBLIC_URL || 'http://localhost:3000';

    // 4. Création de l'Order PENDING
    const order = await prisma.order.create({
      data: {
        userId: auth.userId,
        organizationId: auth.organizationId,
        amount: parsed.data.amountXof,
        currency: 'XOF',
        provider: parsed.data.provider.toLowerCase(),
        status: 'PENDING',
        expiresAt: new Date(Date.now() + ORDER_EXPIRY_MS),
        customerName: customerName || null,
        customerPhone: customerPhone || null,
        customerEmail: customerEmail || null,
        metadata: {
          source: 'QUICK_LINK',
          title: parsed.data.title,
          contactId: parsed.data.contactId || null,
          customerName: customerName || null,
          customerPhone: customerPhone || null,
        },
      },
    });

    // 5. Génération du lien de paiement (Bictorys ou Stripe)
    try {
      let paymentUrl: string;
      let providerChargeId: string;

      if (parsed.data.provider === 'STRIPE') {
        const secret = process.env.STRIPE_SECRET_KEY;
        if (!secret) {
          throw new Error('Passerelle Stripe non configurée (STRIPE_SECRET_KEY manquant).');
        }

        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secret}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            mode: 'payment',
            'payment_method_types[0]': 'card',
            'line_items[0][price_data][currency]': 'xof',
            'line_items[0][price_data][unit_amount]': String(parsed.data.amountXof),
            'line_items[0][price_data][product_data][name]': parsed.data.title,
            'line_items[0][quantity]': '1',
            success_url: `${publicUrl}/app/payments?status=success&orderId=${order.id}`,
            cancel_url: `${publicUrl}/app/payments?status=failed&orderId=${order.id}`,
            client_reference_id: order.id,
          }),
        });

        const stripeData = (await stripeRes.json().catch(() => null)) as {
          id?: string;
          url?: string;
          error?: { message?: string };
        } | null;

        if (!stripeRes.ok || !stripeData?.url || !stripeData?.id) {
          throw new Error(
            stripeData?.error?.message || 'Échec d’initialisation de la session Stripe.',
          );
        }

        paymentUrl = stripeData.url;
        providerChargeId = stripeData.id;
      } else {
        // BICTORYS
        const provider = getProvider();
        const chargeCustomer: { name?: string; email?: string; phone?: string } = {
          name: customerName || 'Client Syncrolum',
          ...(customerEmail ? { email: customerEmail } : {}),
          ...(customerPhone ? { phone: customerPhone } : {}),
        };

        const chargeResult = await breaker.execute(() =>
          provider.charge({
            amount: parsed.data.amountXof,
            currency: 'XOF',
            customer: chargeCustomer,
            successUrl: `${publicUrl}/app/payments?status=success&orderId=${order.id}`,
            failureUrl: `${publicUrl}/app/payments?status=failed&orderId=${order.id}`,
            externalRef: order.id,
            metadata: {
              title: parsed.data.title,
              source: 'QUICK_LINK',
            },
          }),
        );

        paymentUrl = chargeResult.paymentUrl;
        providerChargeId = chargeResult.providerChargeId;
      }

      // 6. Mise à jour de l'Order avec les références de paiement
      await prisma.order.update({
        where: { id: order.id },
        data: {
          providerChargeId,
          paymentUrl,
        },
      });

      // 7. Construction du message WhatsApp prêt au partage
      const cleanPhone = (customerPhone || '').replace(/[^0-9]/g, '');
      const greeting = customerName ? `Bonjour ${customerName}, ` : 'Bonjour, ';
      const msg = `${greeting}voici votre lien sécurisé pour régler ${parsed.data.title} (${parsed.data.amountXof} XOF) : ${paymentUrl}`;
      const whatsappShareUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;

      return NextResponse.json(
        {
          orderId: order.id,
          paymentUrl,
          amountXof: parsed.data.amountXof,
          whatsappShareUrl,
        },
        { status: 201 },
      );
    } catch (err) {
      // 8. Marquage en FAILED si le provider échoue
      await prisma.order
        .update({
          where: { id: order.id },
          data: { status: 'FAILED' },
        })
        .catch(() => {});

      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        {
          error: 'PAYMENT_PROVIDER_ERROR',
          message: `Échec d'initialisation du paiement : ${msg}`,
        },
        { status: 502 },
      );
    }
  });
}
