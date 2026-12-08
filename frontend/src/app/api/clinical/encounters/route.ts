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
import { CarePipelineStage, TriageLevel } from '@/types/clinical-lot5';

const admissionSchema = z.object({
  contactId: z.string().optional(),
  patientName: z.string().min(2),
  ageYears: z.number().int().min(0).max(130).optional(),
  gender: z.string().optional(),
  phoneE164: z.string().optional(),
  residence: z.string().optional(),
  ippCode: z.string().optional(),
  cnamOrCmuNumber: z.string().optional(),
  bloodGroup: z.string().optional(),
  criticalAllergies: z.array(z.string()).optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNo: z.string().optional(),
  insuranceCoveragePct: z.number().int().min(0).max(100).optional(),

  dossierRef: z.string().optional(),
  ticketNumber: z.string().optional(),
  pipelineCode: z.string().default('pipe_soins_live'),
  stage: z.nativeEnum(CarePipelineStage).default(CarePipelineStage.WAITING_ROOM),
  triageLevel: z.nativeEnum(TriageLevel).default(TriageLevel.LEVEL_3_RELATIVE),
  specialty: z.string().min(2),
  practitionerName: z.string().min(2),
  boxCode: z.string().optional(),
  chiefComplaint: z.string().optional(),
  feeTotalXof: z.number().nonnegative().default(0),

  vitals: z
    .object({
      measuredBy: z.string().optional(),
      bloodPressure: z.string().optional(),
      heartRateBpm: z.number().int().optional(),
      spo2Pct: z.number().int().optional(),
      temperatureC: z.number().optional(),
      glycemiaGL: z.number().optional(),
      weightKg: z.number().optional(),
      heightCm: z.number().optional(),
    })
    .optional(),
});

// Cache mémoire souverain pour démonstrations et tests locaux
const MEMORY_ENCOUNTERS: any[] = [
  {
    id: 'enc-1',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    dossierRef: '#RDV-2024-8841',
    ticketNumber: '#A-024',
    pipelineCode: 'pipe_soins_live',
    stage: 'IN_CONSULTATION',
    triageLevel: 'LEVEL_2_ABSOLUTE',
    specialty: 'Cardiologie & Métabolisme',
    practitionerName: 'Dr. Christian Yao',
    boxCode: 'Box 04',
    chiefComplaint: 'Diabète T2 · HTA · Bilan de contrôle & ECG D2',
    feeTotalXof: BigInt(30000),
    insurerShareXof: BigInt(24000),
    patientCopayXof: BigInt(6000),
    elapsedSeconds: 840,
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
    createdAt: new Date().toISOString(),
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      ageYears: 52,
      gender: 'M',
      phoneE164: '+22507489211',
      bloodGroup: 'O+',
      criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
      insuranceProvider: 'Ascoma Santé (80%)',
      insuranceCoveragePct: 80,
    },
    vitals: [
      {
        id: 'vit-1',
        measuredBy: 'Inf. Salimata Bakayoko',
        bloodPressure: '135/85',
        heartRateBpm: 74,
        spo2Pct: 98,
        temperatureC: 37.1,
        glycemiaGL: 1.05,
        weightKg: 78,
        heightCm: 179,
        bmi: 24.3,
        ecgSnapshotJson: {
          lead: 'D2',
          prMs: 160,
          qrsMs: 88,
          qtcMs: 412,
          rhythm: 'Sinusal Régulier',
        },
        measuredAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: 'enc-2',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_02',
    dossierRef: '#ADM-2024-9109',
    ticketNumber: '#A-025',
    pipelineCode: 'pipe_soins_live',
    stage: 'TRIAGE_ENTRY',
    triageLevel: 'LEVEL_3_RELATIVE',
    specialty: 'Médecine Générale',
    practitionerName: 'Dr. K. Noko',
    boxCode: 'Box 01',
    chiefComplaint: 'Douleur thoracique aiguë atypique',
    feeTotalXof: BigInt(25000),
    insurerShareXof: BigInt(20000),
    patientCopayXof: BigInt(5000),
    elapsedSeconds: 240,
    patientName: 'Kouassi Kouamé',
    patientAge: 38,
    patientGender: 'M',
    criticalAllergies: [],
    insuranceLabel: 'Ascoma Santé (80%)',
    latestVitals: {
      id: 'vit-2',
      measuredBy: 'Inf. Yao',
      measuredAtIso: new Date().toISOString(),
      bloodPressure: '120/80',
      heartRateBpm: 82,
      spo2Pct: 99,
      temperatureC: 36.8,
      glycemiaGL: 0.95,
      weightKg: 72,
      heightCm: 175,
      bmi: 23.5,
      ecgLead: 'DII SYNCHRONE',
      prMs: 150,
      qrsMs: 84,
      qtcMs: 408,
    },
    createdAt: new Date().toISOString(),
    contact: {
      id: 'cnt_02',
      fullName: 'Kouassi Kouamé',
      ageYears: 38,
      gender: 'M',
      phoneE164: '+22501020304',
      bloodGroup: 'A+',
      criticalAllergies: [],
      insuranceProvider: 'Ascoma Santé (80%)',
      insuranceCoveragePct: 80,
    },
    vitals: [
      {
        id: 'vit-2',
        measuredBy: 'Inf. Yao',
        bloodPressure: '120/80',
        heartRateBpm: 78,
        spo2Pct: 99,
        temperatureC: 36.8,
        measuredAt: new Date().toISOString(),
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

  const stage = req.nextUrl.searchParams.get('stage') as CarePipelineStage | null;

  if ((prisma as any).clinicalEncounter?.findMany) {
    try {
      const encounters = await (prisma as any).clinicalEncounter.findMany({
        where: {
          locationId: location.id,
          ...(stage ? { stage } : {}),
        },
        include: {
          contact: true,
          vitals: { orderBy: { measuredAt: 'desc' }, take: 1 },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (encounters && encounters.length > 0) {
        return jsonSuccess(encounters);
      }
    } catch {
      // Fallback
    }
  }

  const filtered = stage ? MEMORY_ENCOUNTERS.filter((e) => e.stage === stage) : MEMORY_ENCOUNTERS;

  return jsonSuccess(filtered);
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, admissionSchema);
  if (errorResponse || !data) return errorResponse;

  const feeTotal = BigInt(Math.round(data.feeTotalXof));
  const coveragePct = data.insuranceCoveragePct ?? 0;
  const insurerShare = (feeTotal * BigInt(coveragePct)) / BigInt(100);
  const patientCopay = feeTotal - insurerShare;

  const bmi =
    data.vitals?.weightKg && data.vitals?.heightCm
      ? Number((data.vitals.weightKg / Math.pow(data.vitals.heightCm / 100, 2)).toFixed(1))
      : undefined;

  if ((prisma as any).clinicalEncounter?.create && (prisma as any).$transaction) {
    try {
      const result = await (prisma as any).$transaction(async (tx: any) => {
        const contact = data.contactId
          ? await tx.contact.update({
              where: { id: data.contactId },
              data: {
                isPatient: true,
                ...(data.ippCode ? { ippCode: data.ippCode } : {}),
                ...(data.cnamOrCmuNumber ? { cnamOrCmuNumber: data.cnamOrCmuNumber } : {}),
                ...(data.bloodGroup ? { bloodGroup: data.bloodGroup } : {}),
                ...(data.criticalAllergies ? { criticalAllergies: data.criticalAllergies } : {}),
                ...(data.insuranceProvider ? { insuranceProvider: data.insuranceProvider } : {}),
                ...(data.insurancePolicyNo ? { insurancePolicyNo: data.insurancePolicyNo } : {}),
                ...(typeof data.insuranceCoveragePct === 'number'
                  ? { insuranceCoveragePct: data.insuranceCoveragePct }
                  : {}),
              },
            })
          : await tx.contact.create({
              data: {
                locationId: location.id,
                fullName: data.patientName,
                ageYears: data.ageYears,
                gender: data.gender,
                phoneE164: data.phoneE164,
                residence: data.residence,
                isPatient: true,
                ippCode: data.ippCode ?? `IPP-CI-${Date.now().toString().slice(-6)}`,
                cnamOrCmuNumber: data.cnamOrCmuNumber,
                bloodGroup: data.bloodGroup,
                criticalAllergies: data.criticalAllergies ?? [],
                insuranceProvider: data.insuranceProvider,
                insurancePolicyNo: data.insurancePolicyNo,
                insuranceCoveragePct: data.insuranceCoveragePct,
              },
            });

        const encounter = await tx.clinicalEncounter.create({
          data: {
            locationId: location.id,
            contactId: contact.id,
            dossierRef:
              data.dossierRef ??
              `#ADM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
            ticketNumber: data.ticketNumber ?? `#A-${Math.floor(10 + Math.random() * 89)}`,
            pipelineCode: data.pipelineCode,
            stage: data.stage,
            triageLevel: data.triageLevel,
            specialty: data.specialty,
            practitionerName: data.practitionerName,
            boxCode: data.boxCode,
            chiefComplaint: data.chiefComplaint,
            feeTotalXof: feeTotal,
            insurerShareXof: insurerShare,
            patientCopayXof: patientCopay,
            vitals: data.vitals
              ? {
                  create: {
                    measuredBy: data.vitals.measuredBy,
                    bloodPressure: data.vitals.bloodPressure,
                    heartRateBpm: data.vitals.heartRateBpm,
                    spo2Pct: data.vitals.spo2Pct,
                    temperatureC: data.vitals.temperatureC,
                    glycemiaGL: data.vitals.glycemiaGL,
                    weightKg: data.vitals.weightKg,
                    heightCm: data.vitals.heightCm,
                    bmi,
                  },
                }
              : undefined,
          },
          include: { contact: true, vitals: true },
        });

        return encounter;
      });

      return jsonSuccess(result, 201);
    } catch {
      // Fallback
    }
  }

  // Simulation souveraine complète
  const newEncounter = {
    id: `enc-${Date.now()}`,
    locationId: location.id,
    contactId: data.contactId ?? `cnt-${Date.now()}`,
    dossierRef:
      data.dossierRef ??
      `#ADM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    ticketNumber: data.ticketNumber ?? `#A-${Math.floor(10 + Math.random() * 89)}`,
    pipelineCode: data.pipelineCode,
    stage: data.stage,
    triageLevel: data.triageLevel,
    specialty: data.specialty,
    practitionerName: data.practitionerName,
    boxCode: data.boxCode ?? 'Box 01',
    chiefComplaint: data.chiefComplaint ?? 'Admission urgente',
    feeTotalXof: feeTotal,
    insurerShareXof: insurerShare,
    patientCopayXof: patientCopay,
    elapsedSeconds: 0,
    createdAt: new Date().toISOString(),
    contact: {
      id: data.contactId ?? `cnt-${Date.now()}`,
      fullName: data.patientName,
      ageYears: data.ageYears,
      gender: data.gender,
      phoneE164: data.phoneE164,
      bloodGroup: data.bloodGroup,
      criticalAllergies: data.criticalAllergies ?? [],
      insuranceProvider: data.insuranceProvider,
      insuranceCoveragePct: data.insuranceCoveragePct,
    },
    vitals: data.vitals
      ? [
          {
            id: `vit-${Date.now()}`,
            ...data.vitals,
            bmi,
            measuredAt: new Date().toISOString(),
          },
        ]
      : [],
  };

  MEMORY_ENCOUNTERS.unshift(newEncounter);
  return jsonSuccess(newEncounter, 201);
}
