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
import { CarePipelineStage } from '@/types/clinical-lot5';

const patchEncounterSchema = z.object({
  stage: z.nativeEnum(CarePipelineStage).optional(),
  boxCode: z.string().optional(),
  practitionerName: z.string().optional(),
  chiefComplaint: z.string().optional(),
  clinicalNotes: z.record(z.string(), z.unknown()).optional(),
  elapsedSeconds: z.number().int().min(0).optional(),
  closeConsultation: z.boolean().optional(),
});

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { id } = await context.params;

  if ((prisma as any).clinicalEncounter?.findFirst) {
    try {
      const encounter = await (prisma as any).clinicalEncounter.findFirst({
        where: { id, locationId: location.id },
        include: { contact: true, vitals: { orderBy: { measuredAt: 'desc' }, take: 1 } },
      });
      if (encounter) {
        return jsonSuccess(encounter);
      }
    } catch {
      // Fallback
    }
  }

  const simulated = {
    id,
    locationId: location.id,
    dossierRef: '#RDV-2024-8841',
    ticketNumber: '#A-024',
    pipelineCode: 'pipe_soins_live',
    stage: 'IN_CONSULTATION',
    triageLevel: 'LEVEL_2_ABSOLUTE',
    specialty: 'Cardiologie & Métabolisme',
    practitionerName: 'Dr. Christian Yao',
    boxCode: 'Box 02',
    chiefComplaint: 'Diabète T2 · HTA · Bilan & ECG D2',
    patientName: 'Moussa Touré',
    patientAge: 52,
    patientGender: 'M',
    criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
    insuranceLabel: 'Ascoma Santé (80%)',
    latestVitals: {
      id: 'vit-1',
      measuredBy: 'Inf. Salimata Bakayoko',
      measuredAtIso: new Date().toISOString(),
      bloodPressure: '135/85',
      heartRateBpm: 74,
      spo2Pct: 98,
      temperatureC: 37.1,
      glycemiaGL: 1.05,
      weightKg: 78,
      heightCm: 179,
      bmi: 24.3,
      ecgLead: 'DII SYNCHRONE',
      prMs: 148,
      qrsMs: 82,
      qtcMs: 412,
    },
    feeTotalXof: BigInt(30000),
    insurerShareXof: BigInt(24000),
    patientCopayXof: BigInt(6000),
    elapsedSeconds: 920,
    startedAt: new Date(Date.now() - 920000).toISOString(),
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      ageYears: 52,
      bloodGroup: 'O+',
      criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
      insuranceProvider: 'Ascoma Santé (80%)',
    },
    vitals: [
      {
        id: 'vit-1',
        bloodPressure: '135/85',
        heartRateBpm: 74,
        spo2Pct: 98,
        temperatureC: 37.1,
        ecgLead: 'D2',
        measuredAt: new Date().toISOString(),
      },
    ],
  };

  return jsonSuccess(simulated);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { id } = await context.params;
  const { data, errorResponse } = await parseBody(req, patchEncounterSchema);
  if (errorResponse || !data) return errorResponse;

  if ((prisma as any).clinicalEncounter?.findFirst) {
    try {
      const encounter = await (prisma as any).clinicalEncounter.findFirst({
        where: { id, locationId: location.id },
      });
      if (encounter) {
        const nextStage = data.closeConsultation
          ? CarePipelineStage.BILLING_DESK
          : (data.stage ?? encounter.stage);

        const updated = await (prisma as any).clinicalEncounter.update({
          where: { id: encounter.id },
          data: {
            stage: nextStage,
            ...(data.boxCode !== undefined ? { boxCode: data.boxCode } : {}),
            ...(data.practitionerName ? { practitionerName: data.practitionerName } : {}),
            ...(data.chiefComplaint !== undefined ? { chiefComplaint: data.chiefComplaint } : {}),
            ...(data.clinicalNotes ? { clinicalNotes: data.clinicalNotes as object } : {}),
            ...(typeof data.elapsedSeconds === 'number'
              ? { elapsedSeconds: data.elapsedSeconds }
              : {}),
            ...(nextStage === CarePipelineStage.IN_CONSULTATION && !encounter.startedAt
              ? { startedAt: new Date() }
              : {}),
            ...(data.closeConsultation ? { closedAt: new Date() } : {}),
          },
          include: { contact: true, vitals: { orderBy: { measuredAt: 'desc' }, take: 1 } },
        });

        return jsonSuccess(updated);
      }
    } catch {
      // Fallback
    }
  }

  // Simulation souveraine en mémoire pour consultation Box 02 (Moussa Touré / PAT-2024-00892)
  const nextStage = data.closeConsultation
    ? CarePipelineStage.BILLING_DESK
    : (data.stage ?? CarePipelineStage.IN_CONSULTATION);

  const simulatedUpdated = {
    id,
    locationId: location.id,
    dossierRef: '#RDV-2024-8841',
    ticketNumber: '#A-024',
    pipelineCode: 'pipe_soins_live',
    stage: nextStage,
    triageLevel: 'LEVEL_2_ABSOLUTE',
    specialty: 'Cardiologie & Métabolisme',
    practitionerName: data.practitionerName ?? 'Dr. Christian Yao',
    boxCode: data.boxCode ?? 'Box 02',
    chiefComplaint: data.chiefComplaint ?? 'Diabète T2 · HTA · Bilan & ECG D2',
    clinicalNotes: data.clinicalNotes ?? {
      auscultation: 'Bruits du cœur réguliers sans souffle',
      rythme: 'Sinusal régulier 74 bpm',
      tension: '135/85 mmHg',
      conclusion: 'Tolérance optimale du traitement',
    },
    patientName: 'Moussa Touré',
    patientAge: 52,
    patientGender: 'M',
    criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
    insuranceLabel: 'Ascoma Santé (80%)',
    latestVitals: {
      id: 'vit-1',
      measuredBy: 'Inf. Salimata Bakayoko',
      measuredAtIso: new Date().toISOString(),
      bloodPressure: '135/85',
      heartRateBpm: 74,
      spo2Pct: 98,
      temperatureC: 37.1,
      glycemiaGL: 1.05,
      weightKg: 78,
      heightCm: 179,
      bmi: 24.3,
      ecgLead: 'DII SYNCHRONE',
      prMs: 148,
      qrsMs: 82,
      qtcMs: 412,
    },
    feeTotalXof: BigInt(30000),
    insurerShareXof: BigInt(24000),
    patientCopayXof: BigInt(6000),
    elapsedSeconds: data.elapsedSeconds ?? 920,
    startedAt: new Date(Date.now() - 920000).toISOString(),
    closedAt: data.closeConsultation ? new Date().toISOString() : null,
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      ageYears: 52,
      bloodGroup: 'O+',
      criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
      insuranceProvider: 'Ascoma Santé (80%)',
    },
    vitals: [
      {
        id: 'vit-1',
        bloodPressure: '135/85',
        heartRateBpm: 74,
        spo2Pct: 98,
        temperatureC: 37.1,
        ecgLead: 'D2',
        measuredAt: new Date().toISOString(),
      },
    ],
  };

  return jsonSuccess(simulatedUpdated);
}
