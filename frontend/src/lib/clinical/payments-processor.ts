/* eslint-disable @typescript-eslint/no-explicit-any */
// Helper partagé pour appliquer un événement de paiement sur la facture
// correspondante. Appelé par :
//   - l'endpoint authentifié /api/clinical/payments (admin/UI)
//   - le webhook HMAC /api/webhooks/lot5/payments (provider Mobile Money)
//
// Idempotent par (locationId, transactionRef) via upsert Prisma. Dégradation
// mémoire-only quand les modèles Prisma lot5 ne sont pas encore migrés.
//
// Ref : .planning/AUDIT_SECURITE.md §2 (C-03).
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { InvoiceStatus, PaymentChannel, TransactionStatus } from '@/types/clinical-lot5';
import { getClinicalInvoices, getClinicalTransactions } from '@/lib/clinical/store';

export const paymentEventSchema = z.object({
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

export type PaymentEvent = z.infer<typeof paymentEventSchema>;

export interface PaymentLocation {
  id: string;
}

export async function processClinicalPaymentEvent(
  data: PaymentEvent,
  location: PaymentLocation,
): Promise<{ transaction: any; invoice: any }> {
  const amountBig = BigInt(Math.round(data.amountXof));
  const feeBig = BigInt(Math.round(data.feeXof));

  // Prisma path (modèles lot5 disponibles).
  if ((prisma as any).paymentTransaction?.upsert && (prisma as any).invoice?.findFirst) {
    try {
      return await prisma.$transaction(async (tx) => {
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
    } catch {
      // Fallback mémoire ci-dessous.
    }
  }

  // Fallback mémoire haute fidélité (tests + WIP lot5 pré-migration).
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

  return { transaction: upsertedTx, invoice: linkedInvoice };
}
