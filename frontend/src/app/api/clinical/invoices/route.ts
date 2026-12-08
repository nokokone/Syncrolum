/* eslint-disable @typescript-eslint/no-explicit-any */
// Mock/WIP clinical route — `any` typings cover Prisma models not yet in the
// main schema; guarded by `requireClinicalAuth`.
export const runtime = 'nodejs';

import crypto from 'crypto';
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
import { InvoiceStatus } from '@/types/clinical-lot5';
import { getClinicalInvoices } from '@/lib/clinical/store';

const lineItemSchema = z.object({
  code: z.string().optional(),
  description: z.string().min(2),
  quantity: z.number().int().min(1).default(1),
  unitPriceXof: z.number().nonnegative(),
  coveragePct: z.number().int().min(0).max(100).optional(),
});

const createInvoiceSchema = z.object({
  contactId: z.string().optional(),
  encounterId: z.string().optional(),
  invoiceNumber: z.string().optional(),
  insurerCoveragePct: z.number().int().min(0).max(100).default(0),
  dueAtIso: z.string().optional(),
  lineItems: z.array(lineItemSchema).min(1),
});

// Cache mémoire pour démonstration et tests de facturation
export const MEMORY_INVOICES: any[] = [
  {
    id: 'inv-1',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    encounterId: 'enc-1',
    invoiceNumber: 'INV-2024-00892',
    receiptNumber: 'REC-2024-00892',
    paymentSlug: 'inv-2024-00892',
    status: 'PENDING_PAYMENT',
    currency: 'XOF',
    issuerName: 'Clinique Médicale Abidjan Nord',
    issuerTaxId: '1408921-X',
    debtorName: 'Moussa Touré',
    debtorContact: '+22507489211',
    subtotalXof: BigInt(30000),
    insurerCoveragePct: 80,
    insurerCoverageXof: BigInt(24000),
    patientCopayXof: BigInt(6000),
    paidAmountXof: BigInt(0),
    remainingBalanceXof: BigInt(6000),
    issuedAt: new Date().toISOString(),
    issuedAtIso: new Date().toISOString(),
    dueAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    dueAtIso: new Date(Date.now() + 7 * 86400000).toISOString(),
    paidAtIso: null,
    sha256Hash: '4b29f018e1823abce8921004128f9a2b89412',
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      phoneE164: '+22507489211',
      email: 'm.toure@omnidistrib.ci',
      insuranceProvider: 'Ascoma Santé (80%)',
    },
    lineItems: [
      {
        id: 'li-1',
        code: 'CS-SPE',
        description: 'Consultation Spécialiste Cardiologie',
        quantity: 1,
        unitPriceXof: BigInt(25000),
        totalXof: BigInt(25000),
        coveragePct: 80,
        insurerShareXof: BigInt(20000),
        patientShareXof: BigInt(5000),
      },
      {
        id: 'li-2',
        code: 'ECG-D2',
        description: 'Électrocardiogramme D2 & Glycémie',
        quantity: 1,
        unitPriceXof: BigInt(5000),
        totalXof: BigInt(5000),
        coveragePct: 80,
        insurerShareXof: BigInt(4000),
        patientShareXof: BigInt(1000),
      },
    ],
  },
];

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  if ((prisma as any).invoice?.findMany) {
    try {
      const invoices = await (prisma as any).invoice.findMany({
        where: {
          OR: [{ locationId: location.id }, { organizationId: location.id }],
        },
        include: { lineItems: true, contact: true },
        orderBy: { issuedAt: 'desc' },
      });
      if (invoices && invoices.length > 0) {
        return jsonSuccess(invoices);
      }
    } catch {
      // Fallback
    }
  }

  return jsonSuccess(getClinicalInvoices());
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, createInvoiceSchema);
  if (errorResponse || !data) return errorResponse;

  const computedLines = data.lineItems.map((line) => {
    const unit = BigInt(Math.round(line.unitPriceXof));
    const total = unit * BigInt(line.quantity);
    const pct = line.coveragePct ?? data.insurerCoveragePct;
    const insurerShare = (total * BigInt(pct)) / BigInt(100);
    const patientShare = total - insurerShare;
    return {
      code: line.code,
      description: line.description,
      quantity: line.quantity,
      unitPriceXof: unit,
      totalXof: total,
      coveragePct: pct,
      insurerShareXof: insurerShare,
      patientShareXof: patientShare,
    };
  });

  const subtotalXof = computedLines.reduce((acc, l) => acc + l.totalXof, BigInt(0));
  const insurerCoverageXof = computedLines.reduce((acc, l) => acc + l.insurerShareXof, BigInt(0));
  const patientCopayXof = computedLines.reduce((acc, l) => acc + l.patientShareXof, BigInt(0));

  const invoiceNumber =
    data.invoiceNumber ??
    `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
  const slug = invoiceNumber.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const sha256Hash = crypto
    .createHash('sha256')
    .update(`${location.externalLocationId}:${invoiceNumber}:${subtotalXof.toString()}`)
    .digest('hex');

  if ((prisma as any).invoice?.create) {
    try {
      const created = await (prisma as any).invoice.create({
        data: {
          locationId: location.id,
          contactId: data.contactId,
          encounterId: data.encounterId,
          invoiceNumber,
          paymentSlug: slug,
          status:
            patientCopayXof === BigInt(0) ? InvoiceStatus.PAID : InvoiceStatus.PENDING_PAYMENT,
          currency: 'XOF',
          subtotalXof,
          insurerCoveragePct: data.insurerCoveragePct,
          insurerCoverageXof,
          patientCopayXof,
          paidAmountXof: patientCopayXof === BigInt(0) ? subtotalXof : BigInt(0),
          remainingBalanceXof: patientCopayXof,
          dueAt: data.dueAtIso ? new Date(data.dueAtIso) : null,
          paidAt: patientCopayXof === BigInt(0) ? new Date() : null,
          sha256Hash,
          lineItems: { create: computedLines },
        },
        include: { lineItems: true, contact: true },
      });

      return jsonSuccess(created, 201);
    } catch {
      // Fallback
    }
  }

  // Simulation mémoire haute-fidélité
  const simulatedInvoice = {
    id: `inv-${Date.now()}`,
    locationId: location.id,
    contactId: data.contactId ?? 'cnt_01',
    encounterId: data.encounterId,
    invoiceNumber,
    paymentSlug: slug,
    status: patientCopayXof === BigInt(0) ? InvoiceStatus.PAID : InvoiceStatus.PENDING_PAYMENT,
    currency: 'XOF',
    subtotalXof,
    insurerCoveragePct: data.insurerCoveragePct,
    insurerCoverageXof,
    patientCopayXof,
    paidAmountXof: patientCopayXof === BigInt(0) ? subtotalXof : BigInt(0),
    remainingBalanceXof: patientCopayXof,
    issuedAt: new Date().toISOString(),
    dueAt: data.dueAtIso ?? new Date(Date.now() + 7 * 86400000).toISOString(),
    paidAt: patientCopayXof === BigInt(0) ? new Date().toISOString() : null,
    sha256Hash,
    lineItems: computedLines.map((cl, idx) => ({
      id: `li-${Date.now()}-${idx}`,
      ...cl,
    })),
  };

  getClinicalInvoices().unshift(simulatedInvoice);
  return jsonSuccess(simulatedInvoice, 201);
}
