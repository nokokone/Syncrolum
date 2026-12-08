/* eslint-disable @typescript-eslint/no-explicit-any */
// Mock/WIP clinical route — `any` typings cover Prisma models not yet in the
// main schema; guarded by `requireClinicalAuth`.
export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  jsonError,
  jsonSuccess,
  parseBody,
  requireClinicalAuth,
  resolveLocation,
} from '@/lib/api-helpers';
import { getClinicalTransactions } from '@/lib/clinical/store';
import { paymentEventSchema, processClinicalPaymentEvent } from '@/lib/clinical/payments-processor';

// Backward-compat : schéma exporté sous son ancien nom pour les callers externes.
export const paymentWebhookSchema = paymentEventSchema;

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

  const result = await processClinicalPaymentEvent(data, location);
  return jsonSuccess(result);
}
