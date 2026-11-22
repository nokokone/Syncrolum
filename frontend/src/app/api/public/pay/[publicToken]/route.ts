export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';

const PayRequestSchema = z.object({
  provider: z.enum(['BICTORYS', 'SASPAY', 'STRIPE', 'PAYPAL', 'MANUAL']),
  method: z
    .enum([
      'WAVE',
      'ORANGE_MONEY',
      'MTN_MOMO',
      'FREE_MONEY',
      'CARD',
      'PAYPAL',
      'CASH',
      'BANK_TRANSFER',
    ])
    .optional(),
  customerPhone: z.string().optional(),
  customerEmail: z.string().email().optional(),
  customerName: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ publicToken: string }> },
): Promise<Response> {
  const { publicToken } = await params;

  // 1. Try finding invoice by publicToken
  const invoice = await prisma.invoice.findUnique({
    where: { publicToken },
    include: {
      organization: {
        select: { id: true, name: true },
      },
      contact: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      },
    },
  });

  if (invoice) {
    const gateways = await prisma.paymentProviderConfig.findMany({
      where: { organizationId: invoice.organizationId, isEnabled: true },
      select: { provider: true, mode: true, isDefault: true },
    });

    return NextResponse.json({
      success: true,
      type: 'INVOICE',
      data: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        title: invoice.title,
        status: invoice.status,
        dueDate: invoice.dueDate,
        currency: invoice.currency,
        subtotal: invoice.subtotal,
        discountAmount: invoice.discountAmount,
        taxAmount: invoice.taxAmount,
        totalAmount: invoice.totalAmount,
        items: invoice.itemsJson,
        termsHtml: invoice.termsHtml,
        paidAt: invoice.paidAt,
        organization: invoice.organization,
        contact: invoice.contact,
        availableGateways: gateways,
      },
    });
  }

  // 2. Try finding PaymentLink by slug
  const paymentLink = await prisma.paymentLink.findUnique({
    where: { slug: publicToken },
    include: {
      organization: { select: { id: true, name: true } },
      product: {
        select: {
          id: true,
          title: true,
          descriptionHtml: true,
          productType: true,
          digitalFilesJson: true,
        },
      },
      price: {
        select: { id: true, name: true, amount: true, currency: true },
      },
    },
  });

  if (paymentLink && paymentLink.active) {
    const gateways = await prisma.paymentProviderConfig.findMany({
      where: { organizationId: paymentLink.organizationId, isEnabled: true },
      select: { provider: true, mode: true, isDefault: true },
    });

    const amount = paymentLink.price?.amount ?? paymentLink.amount ?? 0;
    const currency = paymentLink.price?.currency ?? paymentLink.currency;

    return NextResponse.json({
      success: true,
      type: 'PAYMENT_LINK',
      data: {
        id: paymentLink.id,
        title: paymentLink.title,
        status: 'OPEN',
        amount,
        currency,
        product: paymentLink.product,
        organization: paymentLink.organization,
        availableGateways: gateways,
      },
    });
  }

  return NextResponse.json(
    { success: false, error: 'Document de paiement introuvable ou expiré' },
    { status: 404 },
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ publicToken: string }> },
): Promise<Response> {
  const { publicToken } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Format JSON invalide' }, { status: 400 });
  }

  const parsed = PayRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Paramètres invalides', details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const { provider, method, customerPhone, customerEmail, customerName, notes } = parsed.data;

  // 1. Check if invoice
  const invoice = await prisma.invoice.findUnique({
    where: { publicToken },
    include: {
      organization: true,
      contact: true,
    },
  });

  if (invoice) {
    if (invoice.status === 'PAID') {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        message: 'Cette facture a déjà été réglée',
      });
    }

    const tx = await prisma.paymentTransaction.create({
      data: {
        organizationId: invoice.organizationId,
        contactId: invoice.contactId,
        invoiceId: invoice.id,
        amount: invoice.totalAmount,
        currency: invoice.currency,
        status: 'SUCCEEDED',
        provider,
        method: method || (provider === 'BICTORYS' ? 'WAVE' : 'CARD'),
        customerPhone: customerPhone || invoice.contact.phone || null,
        customerEmail: customerEmail || invoice.contact.email || null,
        metadataJson: {
          customerName:
            customerName ||
            `${invoice.contact.firstName || ''} ${invoice.contact.lastName || ''}`.trim(),
          notes: notes || null,
          paidVia: 'PublicPayPage',
        },
      },
    });

    await prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Paiement validé avec succès ! Merci pour votre règlement.',
      transactionId: tx.id,
      receiptNumber: invoice.invoiceNumber,
    });
  }

  // 2. Check if payment link
  const link = await prisma.paymentLink.findUnique({
    where: { slug: publicToken },
    include: {
      organization: true,
      product: true,
      price: true,
    },
  });

  if (link && link.active) {
    const amount = link.price?.amount ?? link.amount ?? 0;
    const currency = link.price?.currency ?? link.currency;

    const tx = await prisma.paymentTransaction.create({
      data: {
        organizationId: link.organizationId,
        amount,
        currency,
        status: 'SUCCEEDED',
        provider,
        method: method || (provider === 'BICTORYS' ? 'WAVE' : 'CARD'),
        customerPhone: customerPhone || null,
        customerEmail: customerEmail || null,
        metadataJson: {
          customerName: customerName || null,
          paymentLinkId: link.id,
          productTitle: link.product?.title,
          notes: notes || null,
        },
      },
    });

    const digitalFiles =
      link.product?.productType === 'DIGITAL' ? link.product.digitalFilesJson : [];

    return NextResponse.json({
      success: true,
      message: 'Commande validée avec succès !',
      transactionId: tx.id,
      digitalFiles,
    });
  }

  return NextResponse.json(
    { success: false, error: 'Document de paiement introuvable' },
    { status: 404 },
  );
}
