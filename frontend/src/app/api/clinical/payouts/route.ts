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
import { PayoutFrequency, PayoutStatus } from '@/types/clinical-lot5';

const updateScheduleSchema = z.object({
  mode: z.literal('SCHEDULE'),
  bankName: z.string().min(2),
  accountHolder: z.string().min(2),
  ibanOrRib: z.string().min(6),
  bicSwift: z.string().min(4),
  frequency: z.nativeEnum(PayoutFrequency),
  executionTimeUtc: z.string().default('18:00'),
  safetyReserveXof: z.number().nonnegative(),
  minTriggerXof: z.number().nonnegative(),
  sweepSurplusOnly: z.boolean(),
  includeMobileMoneyDaily: z.boolean(),
  notifyWhatsappEmail: z.boolean(),
});

const triggerManualPayoutSchema = z.object({
  mode: z.literal('MANUAL_TRANSFER'),
  amountXof: z.number().positive(),
  memo: z.string().optional(),
});

const payoutActionSchema = z.discriminatedUnion('mode', [
  updateScheduleSchema,
  triggerManualPayoutSchema,
]);

// Mémoire de démonstration & référence pour Clinique Médicale Abidjan Nord
let MEMORY_SCHEDULE: any = {
  locationId: 'loc_abj_med_01',
  bankName: "Société Générale Côte d'Ivoire (SGCI)",
  accountHolder: 'Clinique Médicale Abidjan Nord SAS',
  ibanOrRib: 'CI93 CI00 8011 1200 4892 1004 55',
  bicSwift: 'SGCICIAB',
  frequency: 'DAILY_AUTO',
  executionTimeUtc: '18:00',
  safetyReserveXof: BigInt(500000),
  minTriggerXof: BigInt(200000),
  sweepSurplusOnly: true,
  includeMobileMoneyDaily: true,
  notifyWhatsappEmail: true,
  updatedAt: new Date().toISOString(),
};

const MEMORY_TRANSFERS: any[] = [
  {
    id: 'pay-1',
    locationId: 'loc_abj_med_01',
    payoutRef: 'PAYOUT-2024-0105',
    bordereauRef: 'BOR-91049-SGCI',
    bceaoAckRef: 'ACK-CI-20241018-91049',
    destinationBank: "Société Générale Côte d'Ivoire (SGCI)",
    destinationRib: 'CI93 CI00 8011 1200 4892 1004 55',
    grossAmountXof: BigInt(1850000),
    feeXof: BigInt(0),
    netAmountXof: BigInt(1850000),
    status: 'SETTLED_RTGS',
    memo: 'Balayage quotidien automatique UEMOA',
    sha256Hash: '7f9a2b89412e8921004128f9a2b4b29f018e1823',
    rfc3161Token: 'TSA-UEMOA-20241018-SICA',
    executedAt: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
];

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  if ((prisma as any).payoutSchedule?.findUnique && (prisma as any).payoutTransfer?.findMany) {
    try {
      const [schedule, transfers] = await Promise.all([
        (prisma as any).payoutSchedule.findUnique({ where: { locationId: location.id } }),
        (prisma as any).payoutTransfer.findMany({
          where: { locationId: location.id },
          orderBy: { executedAt: 'desc' },
        }),
      ]);

      if (schedule || (transfers && transfers.length > 0)) {
        return jsonSuccess({ schedule, transfers });
      }
    } catch {
      // Fallback
    }
  }

  return jsonSuccess({
    schedule: MEMORY_SCHEDULE,
    transfers: MEMORY_TRANSFERS,
  });
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, payoutActionSchema);
  if (errorResponse || !data) return errorResponse;

  if (data.mode === 'SCHEDULE') {
    if ((prisma as any).payoutSchedule?.upsert) {
      try {
        const saved = await (prisma as any).payoutSchedule.upsert({
          where: { locationId: location.id },
          update: {
            bankName: data.bankName,
            accountHolder: data.accountHolder,
            ibanOrRib: data.ibanOrRib,
            bicSwift: data.bicSwift,
            frequency: data.frequency,
            executionTimeUtc: data.executionTimeUtc,
            safetyReserveXof: BigInt(Math.round(data.safetyReserveXof)),
            minTriggerXof: BigInt(Math.round(data.minTriggerXof)),
            sweepSurplusOnly: data.sweepSurplusOnly,
            includeMobileMoneyDaily: data.includeMobileMoneyDaily,
            notifyWhatsappEmail: data.notifyWhatsappEmail,
          },
          create: {
            locationId: location.id,
            bankName: data.bankName,
            accountHolder: data.accountHolder,
            ibanOrRib: data.ibanOrRib,
            bicSwift: data.bicSwift,
            frequency: data.frequency,
            executionTimeUtc: data.executionTimeUtc,
            safetyReserveXof: BigInt(Math.round(data.safetyReserveXof)),
            minTriggerXof: BigInt(Math.round(data.minTriggerXof)),
            sweepSurplusOnly: data.sweepSurplusOnly,
            includeMobileMoneyDaily: data.includeMobileMoneyDaily,
            notifyWhatsappEmail: data.notifyWhatsappEmail,
          },
        });
        return jsonSuccess(saved);
      } catch {
        // Fallback
      }
    }

    MEMORY_SCHEDULE = {
      locationId: location.id,
      bankName: data.bankName,
      accountHolder: data.accountHolder,
      ibanOrRib: data.ibanOrRib,
      bicSwift: data.bicSwift,
      frequency: data.frequency,
      executionTimeUtc: data.executionTimeUtc,
      safetyReserveXof: BigInt(Math.round(data.safetyReserveXof)),
      minTriggerXof: BigInt(Math.round(data.minTriggerXof)),
      sweepSurplusOnly: data.sweepSurplusOnly,
      includeMobileMoneyDaily: data.includeMobileMoneyDaily,
      notifyWhatsappEmail: data.notifyWhatsappEmail,
      updatedAt: new Date().toISOString(),
    };
    return jsonSuccess(MEMORY_SCHEDULE);
  }

  // mode === "MANUAL_TRANSFER"
  const reserve: bigint = BigInt(
    MEMORY_SCHEDULE?.safetyReserveXof ?? location.minSafetyReserveXof ?? 500000,
  );
  const amountBig: bigint = BigInt(Math.round(data.amountXof));

  let grossEscrow: bigint = BigInt(3500000); // Trésorerie collectée par défaut (Wave, Orange, Cartes)

  if ((prisma as any).paymentTransaction?.aggregate && (prisma as any).payoutTransfer?.aggregate) {
    try {
      const succeededSum = await (prisma as any).paymentTransaction.aggregate({
        where: { locationId: location.id, status: 'SUCCEEDED' },
        _sum: { amountXof: true },
      });
      const settledPayoutsSum = await (prisma as any).payoutTransfer.aggregate({
        where: { locationId: location.id, status: 'SETTLED_RTGS' },
        _sum: { netAmountXof: true },
      });

      const calcGross =
        BigInt(succeededSum?._sum?.amountXof ?? 0) -
        BigInt(settledPayoutsSum?._sum?.netAmountXof ?? 0);
      if (calcGross > BigInt(0)) {
        grossEscrow = calcGross;
      }
    } catch {
      // Fallback
    }
  }

  const transferableMax = grossEscrow > reserve ? grossEscrow - reserve : BigInt(0);

  if (amountBig > transferableMax) {
    return jsonError(
      'INSUFFICIENT_TRANSFERABLE_BALANCE',
      `Montant supérieur au maximum transférable (${transferableMax.toString()} XOF hors réserve de ${reserve.toString()} XOF).`,
      400,
    );
  }

  const refNum = Math.floor(1000 + Math.random() * 8999);
  const payoutRef = `PAYOUT-${new Date().getFullYear()}-${refNum}`;
  const bordereauRef = `BOR-${Math.floor(10000 + Math.random() * 89999)}-SGCI`;
  const sha256Hash = crypto
    .createHash('sha256')
    .update(`${payoutRef}:${bordereauRef}:${amountBig.toString()}`)
    .digest('hex');

  const destinationBank = MEMORY_SCHEDULE?.bankName ?? "Société Générale Côte d'Ivoire (SGCI)";
  const destinationRib = MEMORY_SCHEDULE?.ibanOrRib ?? 'CI93 CI00 8011 1200 4892 1004 55';

  if ((prisma as any).payoutTransfer?.create) {
    try {
      const transfer = await (prisma as any).payoutTransfer.create({
        data: {
          locationId: location.id,
          payoutRef,
          bordereauRef,
          bceaoAckRef: `ACK-CI-${Date.now()}-${refNum}`,
          destinationBank,
          destinationRib,
          grossAmountXof: amountBig,
          feeXof: BigInt(0),
          netAmountXof: amountBig,
          status: PayoutStatus.SETTLED_RTGS,
          memo: data.memo ?? 'Payout RTGS manuel - Clinique Médicale Abidjan Nord',
          sha256Hash,
          rfc3161Token: `TSA-UEMOA-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-SICA`,
        },
      });
      return jsonSuccess(transfer, 201);
    } catch {
      // Fallback
    }
  }

  const simulatedTransfer = {
    id: `pay-${Date.now()}`,
    locationId: location.id,
    payoutRef,
    bordereauRef,
    bceaoAckRef: `ACK-CI-${Date.now()}-${refNum}`,
    destinationBank,
    destinationRib,
    grossAmountXof: amountBig,
    feeXof: BigInt(0),
    netAmountXof: amountBig,
    status: PayoutStatus.SETTLED_RTGS,
    memo: data.memo ?? 'Payout RTGS manuel - Clinique Médicale Abidjan Nord',
    sha256Hash,
    rfc3161Token: `TSA-UEMOA-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-SICA`,
    executedAt: new Date().toISOString(),
  };

  MEMORY_TRANSFERS.unshift(simulatedTransfer);
  return jsonSuccess(simulatedTransfer, 201);
}
