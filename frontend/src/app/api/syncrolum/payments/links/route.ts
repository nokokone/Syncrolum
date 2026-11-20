// POST /api/syncrolum/payments/links — Génération rapide de lien d'encaissement Bictorys
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import { getProvider, breaker } from '@/lib/server/payments/provider-singleton';

const CreateLinkBody = z.object({
  title: z.string().trim().min(3).max(120),
  amountXof: z.number().int().min(100).max(10_000_000),
  description: z.string().trim().max(500).optional(),
  customerName: z.string().trim().max(120).optional(),
  customerPhone: z.string().trim().max(30).optional(),
  customerEmail: z.string().email().optional().or(z.literal('')),
  contactId: z.string().trim().min(1).max(64).optional(),
});

const ORDER_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 heures

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // 1. Authentification & Résolution Multi-Tenant + Contrôle CSRF strict
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    // 2. Parsing du corps de requête
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps de requête JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = CreateLinkBody.safeParse(body);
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

    // 3. Si contactId fourni, vérification stricte du cloisonnement multi-tenant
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

    // 4. Création de la commande Order scopée sur l'organisation
    const order = await prisma.order.create({
      data: {
        userId: auth.userId,
        organizationId: auth.organizationId,
        amount: parsed.data.amountXof,
        currency: 'XOF',
        provider: 'bictorys',
        status: 'PENDING',
        expiresAt: new Date(Date.now() + ORDER_EXPIRY_MS),
        customerName: customerName || null,
        customerPhone: customerPhone || null,
        customerEmail: customerEmail || null,
        metadata: {
          source: 'PAYMENT_LINK',
          title: parsed.data.title,
          description: parsed.data.description || null,
          contactId: parsed.data.contactId || null,
        },
      },
    });

    // 5. Appel au service Bictorys encapsulé dans le CircuitBreaker
    try {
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
            source: 'PAYMENT_LINK',
          },
        }),
      );

      // 6. Sauvegarde des références de paiement
      await prisma.order.update({
        where: { id: order.id },
        data: {
          providerChargeId: chargeResult.providerChargeId,
          paymentUrl: chargeResult.paymentUrl,
        },
      });

      return NextResponse.json(
        {
          orderId: order.id,
          paymentUrl: chargeResult.paymentUrl,
          amountXof: parsed.data.amountXof,
          currency: 'XOF',
          status: 'PENDING',
        },
        { status: 201 },
      );
    } catch (err) {
      // En cas d'échec Bictorys, marquage en FAILED pour audit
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
          message: `Échec d'initialisation du lien Bictorys : ${msg}`,
        },
        { status: 502 },
      );
    }
  });
}
