export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { findForeignRef, foreignRefMessage } from '@/lib/server/tenant/ownership';

const CreateManualTxSchema = z.object({
  invoiceId: z.string().optional().nullable(),
  contactId: z.string().optional().nullable(),
  amount: z.number().min(0.01, 'Le montant doit être supérieur à 0'),
  currency: z.string().length(3).default('XOF'),
  method: z
    .enum(['CASH', 'BANK_TRANSFER', 'WAVE_DIRECT', 'ORANGE_MONEY_DIRECT', 'MTN_DIRECT', 'OTHER'])
    .default('CASH'),
  customerPhone: z.string().optional().nullable(),
  customerEmail: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const provider = url.searchParams.get('provider');
    const invoiceId = url.searchParams.get('invoiceId');

    const txs = await prisma.paymentTransaction.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(status && status !== 'ALL' ? { status } : {}),
        ...(provider && provider !== 'ALL' ? { provider } : {}),
        ...(invoiceId ? { invoiceId } : {}),
      },
      include: {
        contact: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
        },
        invoice: {
          select: { id: true, invoiceNumber: true, title: true, totalAmount: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({
      success: true,
      data: txs,
      total: txs.length,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = CreateManualTxSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de transaction invalides');
    }

    const data = parsed.data;

    // Isolation : le contact et la facture doivent appartenir à l'organisation
    // (sinon on pouvait marquer « PAYÉE » la facture d'un autre locataire).
    const foreign = await findForeignRef(auth.organizationId, {
      contactId: data.contactId,
      invoiceId: data.invoiceId,
    });
    if (foreign) return jsonError('invalid_reference', 400, foreignRefMessage(foreign));

    const tx = await prisma.paymentTransaction.create({
      data: {
        organizationId: auth.organizationId,
        contactId: data.contactId || null,
        invoiceId: data.invoiceId || null,
        amount: data.amount,
        currency: data.currency,
        status: 'SUCCEEDED',
        provider: 'MANUAL',
        method: data.method,
        providerTxId: data.reference || null,
        customerPhone: data.customerPhone || null,
        customerEmail: data.customerEmail || null,
        metadataJson: { notes: data.notes || null, recordedBy: auth.userId },
      },
    });

    if (data.invoiceId) {
      await prisma.invoice.updateMany({
        where: { id: data.invoiceId, organizationId: auth.organizationId },
        data: {
          status: 'PAID',
          paidAt: new Date(),
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Transaction enregistrée avec succès',
        data: tx,
      },
      { status: 201 },
    );
  });
}
