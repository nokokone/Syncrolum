/* eslint-disable @typescript-eslint/no-explicit-any */
// Mock/WIP clinical route — `any` typings cover Prisma models not yet in the
// main schema; guarded by `requireClinicalAuth`.
export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  jsonError,
  jsonSuccess,
  parseBody,
  requireClinicalAuth,
  resolveLocation,
} from '@/lib/api-helpers';
import { InvoiceStatus, PaymentChannel, TransactionStatus } from '@/types/clinical-lot5';
import { getClinicalInvoices, getClinicalTransactions } from '@/lib/clinical/store';

export const paymentWebhookSchema = z.object({
  transactionRef: z.string().min(2),
  providerTxRef: z.string().optional(),
  invoiceNumber: z.string().optional(),
  contactId: z.string().optional(),
  channel: z.nativeEnum(PaymentChannel),
  status: z.nativeEnum(TransactionStatus),
  amountXof: z.number().nonnegative(),
  feeXof: z.number().nonnegative().default(0),
  payerPhone: z.string().optional(),
  payerEmail: z.string().optional(),
  latencyMs: z.number().int().optional(),
});

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const invoiceNumber = req.nextUrl.searchParams.get('invoiceNumber')?.trim();
  const contactId = req.nextUrl.searchParams.get('contactId')?.trim();
  const channel = req.nextUrl.searchParams.get('channel')?.trim();
  const status = req.nextUrl.searchParams.get('status')?.trim();

  if ((prisma as any).paymentTransaction?.findMany) {
    try {
      const dbTx = await (prisma as any).paymentTransaction.findMany({
        where: {
          locationId: location.id,
          ...(invoiceNumber ? { invoice: { invoiceNumber } } : {}),
          ...(contactId ? { contactId } : {}),
          ...(channel ? { channel } : {}),
          ...(status ? { status } : {}),
        },
        include: {
          invoice: true,
          contact: true,
        },
        orderBy: { occurredAt: 'desc' },
      });
      return jsonSuccess(dbTx);
    } catch {
      // Fallback
    }
  }

  let items = getClinicalTransactions().filter((t) => t.locationId === location.id);
  if (contactId) {
    items = items.filter((t) => t.contactId === contactId);
  }
  if (channel) {
    items = items.filter((t) => t.channel === channel);
  }
  if (status) {
    items = items.filter((t) => t.status === status);
  }

  return jsonSuccess(items);
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, paymentWebhookSchema);
  if (errorResponse || !data) return errorResponse;

  const amountBig = BigInt(Math.round(data.amountXof));
  const feeBig = BigInt(Math.round(data.feeXof));

  // Tente d'exécuter la transaction atomique Prisma si les modèles existent
  if ((prisma as any).paymentTransaction?.upsert && (prisma as any).invoice?.findFirst) {
    try {
      const txRecord = await prisma.$transaction(async (tx) => {
        let linkedInvoice = data.invoiceNumber
          ? await (tx as any).invoice.findFirst({
              where: { locationId: location.id, invoiceNumber: data.invoiceNumber },
            })
          : null;

        const upsertedTx = await (tx as any).paymentTransaction.upsert({
          where: {
            locationId_transactionRef: {
              locationId: location.id,
              transactionRef: data.transactionRef,
            },
          },
          update: {
            providerTxRef: data.providerTxRef,
            channel: data.channel,
            status: data.status,
            amountXof: amountBig,
            feeXof: feeBig,
            payerPhone: data.payerPhone,
            payerEmail: data.payerEmail,
            webhookStatusCode: 200,
            webhookLatencyMs: data.latencyMs ?? 142,
            invoiceId: linkedInvoice?.id,
          },
          create: {
            locationId: location.id,
            transactionRef: data.transactionRef,
            providerTxRef: data.providerTxRef,
            channel: data.channel,
            status: data.status,
            amountXof: amountBig,
            feeXof: feeBig,
            payerPhone: data.payerPhone,
            payerEmail: data.payerEmail,
            contactId: data.contactId ?? linkedInvoice?.contactId ?? null,
            invoiceId: linkedInvoice?.id ?? null,
            webhookStatusCode: 200,
            webhookLatencyMs: data.latencyMs ?? 142,
          },
        });

        if (linkedInvoice && data.status === TransactionStatus.SUCCEEDED) {
          const currentPaid = BigInt(linkedInvoice.paidAmountXof ?? 0);
          const patientCopay = BigInt(linkedInvoice.patientCopayXof ?? 0);
          const nextPaid = currentPaid + amountBig;
          const nextRemaining = patientCopay > nextPaid ? patientCopay - nextPaid : BigInt(0);

          linkedInvoice = await (tx as any).invoice.update({
            where: { id: linkedInvoice.id },
            data: {
              paidAmountXof: nextPaid,
              remainingBalanceXof: nextRemaining,
              status:
                nextRemaining === BigInt(0) ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID,
              paidAt: nextRemaining === BigInt(0) ? new Date() : linkedInvoice.paidAt,
              receiptNumber:
                linkedInvoice.receiptNumber ?? linkedInvoice.invoiceNumber.replace(/^INV-/, 'REC-'),
            },
          });
        }

        return { transaction: upsertedTx, invoice: linkedInvoice };
      });

      return jsonSuccess(txRecord);
    } catch {
      // Fallback mémoire ci-dessous
    }
  }

  // Fallback mémoire haute fidélité
  const memoryInvoices = getClinicalInvoices();
  const memoryTransactions = getClinicalTransactions();

  const linkedInvoice = data.invoiceNumber
    ? memoryInvoices.find((inv) => inv.invoiceNumber === data.invoiceNumber) || null
    : null;

  const existingTxIndex = memoryTransactions.findIndex(
    (t) => t.locationId === location.id && t.transactionRef === data.transactionRef,
  );

  const upsertedTx = {
    id: existingTxIndex >= 0 ? memoryTransactions[existingTxIndex].id : `tx-${Date.now()}`,
    locationId: location.id,
    transactionRef: data.transactionRef,
    providerTxRef: data.providerTxRef ?? null,
    channel: data.channel,
    status: data.status,
    amountXof: amountBig,
    feeXof: feeBig,
    payerPhone: data.payerPhone ?? null,
    payerEmail: data.payerEmail ?? null,
    contactId: data.contactId ?? linkedInvoice?.contactId ?? null,
    invoiceId: linkedInvoice?.id ?? null,
    webhookStatusCode: 200,
    webhookLatencyMs: data.latencyMs ?? 142,
    occurredAt: new Date().toISOString(),
  };

  if (existingTxIndex >= 0) {
    memoryTransactions[existingTxIndex] = upsertedTx;
  } else {
    memoryTransactions.unshift(upsertedTx);
  }

  if (linkedInvoice && data.status === TransactionStatus.SUCCEEDED) {
    const currentPaid = BigInt(linkedInvoice.paidAmountXof ?? 0);
    const patientCopay = BigInt(linkedInvoice.patientCopayXof ?? 0);
    const nextPaid = currentPaid + amountBig;
    const nextRemaining = patientCopay > nextPaid ? patientCopay - nextPaid : BigInt(0);

    linkedInvoice.paidAmountXof = nextPaid;
    linkedInvoice.remainingBalanceXof = nextRemaining;
    linkedInvoice.status =
      nextRemaining === BigInt(0) ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID;
    linkedInvoice.paidAt =
      nextRemaining === BigInt(0) ? new Date().toISOString() : linkedInvoice.paidAt;
    linkedInvoice.receiptNumber =
      linkedInvoice.receiptNumber ?? linkedInvoice.invoiceNumber.replace(/^INV-/, 'REC-');
  }

  return jsonSuccess({ transaction: upsertedTx, invoice: linkedInvoice });
}
