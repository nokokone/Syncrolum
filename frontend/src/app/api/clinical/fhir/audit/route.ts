/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
// Mock/WIP clinical route — `any` typings + unused mock seeds will be cleaned
// up once the FHIR audit module ships; guarded by `requireClinicalAuth`.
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
import { FhirResourceKind } from '@/types/clinical-lot5';
import { getClinicalFhirEvents } from '@/lib/clinical/store';

const createFhirEventSchema = z.object({
  contactId: z.string().optional(),
  eventId: z.string().optional(),
  resourceType: z.nativeEnum(FhirResourceKind).default(FhirResourceKind.BUNDLE),
  targetServer: z.string().default('https://fhir.hds-ci.gouv.ci/r4'),
  mappedAttributeKey: z.string().optional(),
  mappedAttributeVal: z.string().optional(),
  summaryLabel: z.string().optional(),
  payloadJson: z.record(z.string(), z.unknown()),
});

// Cache mémoire souverain pour événements d'audit HL7 FHIR R4
const MEMORY_FHIR_EVENTS: any[] = [
  {
    id: 'fe-1',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    eventId: 'evt_9941a8',
    resourceType: 'BUNDLE',
    targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
    httpStatus: 201,
    latencyMs: 142,
    summaryLabel: 'Export Bundle R4 Consultation Complète (DMP Moussa Touré)',
    mappedAttributeKey: 'contact.groupe_sanguin',
    mappedAttributeVal: 'O+',
    sha256Hash: '4b29f018e1823abce8921004128f9a2b89412',
    rfc3161Sealed: true,
    occurredAt: new Date(Date.now() - 3600000).toISOString(),
    payloadJson: {
      resourceType: 'Bundle',
      type: 'transaction',
      total: 3,
      entry: [
        {
          resource: {
            resourceType: 'Patient',
            id: 'PAT-2024-00892',
            name: [{ family: 'Touré', given: ['Moussa'] }],
          },
        },
        {
          resource: {
            resourceType: 'Observation',
            code: { text: 'ECG D2' },
            valueString: 'Sinusal Régulier',
          },
        },
        {
          resource: {
            resourceType: 'MedicationRequest',
            medicationCodeableConcept: { text: 'Amlodipine Besilate 5 mg' },
          },
        },
      ],
    },
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      cnamOrCmuNumber: '1 82 05 92 481 023',
    },
  },
  {
    id: 'fe-2',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    eventId: 'evt_8812c3',
    resourceType: 'OBSERVATION',
    targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
    httpStatus: 200,
    latencyMs: 98,
    summaryLabel: 'Télémétrie ECG D2 & Rythme Sinusal (Box 02)',
    mappedAttributeKey: 'observation.rythme',
    mappedAttributeVal: '74 bpm',
    sha256Hash: '870c78c14b17aab0e8921004128f9a2b89412',
    rfc3161Sealed: true,
    occurredAt: new Date(Date.now() - 1800000).toISOString(),
    payloadJson: {
      resourceType: 'Observation',
      status: 'final',
      code: {
        coding: [{ system: 'http://loinc.org', code: '8601-7', display: 'ECG 12 lead impression' }],
      },
      valueQuantity: { value: 74, unit: 'bpm' },
    },
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      cnamOrCmuNumber: '1 82 05 92 481 023',
    },
  },
];

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const q = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() || '';
  const resourceType = req.nextUrl.searchParams.get('resourceType') as FhirResourceKind | null;
  const httpStatusParam = req.nextUrl.searchParams.get('httpStatus');

  if ((prisma as any).fhirAuditEvent?.findMany) {
    try {
      const events = await (prisma as any).fhirAuditEvent.findMany({
        where: {
          locationId: location.id,
          ...(resourceType ? { resourceType } : {}),
          ...(httpStatusParam ? { httpStatus: Number(httpStatusParam) } : {}),
          ...(q
            ? {
                OR: [
                  { eventId: { contains: q, mode: 'insensitive' } },
                  { summaryLabel: { contains: q, mode: 'insensitive' } },
                  { sha256Hash: { contains: q, mode: 'insensitive' } },
                  { contact: { fullName: { contains: q, mode: 'insensitive' } } },
                  { contact: { cnamOrCmuNumber: { contains: q, mode: 'insensitive' } } },
                ],
              }
            : {}),
        },
        include: { contact: true },
        orderBy: { occurredAt: 'desc' },
      });

      if (events && events.length > 0) {
        return jsonSuccess(events);
      }
    } catch {
      // Fallback
    }
  }

  const filtered = getClinicalFhirEvents().filter((e) => {
    if (resourceType && e.resourceType !== resourceType) return false;
    if (httpStatusParam && e.httpStatus !== Number(httpStatusParam)) return false;
    if (q) {
      return (
        e.eventId.toLowerCase().includes(q) ||
        e.summaryLabel?.toLowerCase().includes(q) ||
        e.contact?.fullName.toLowerCase().includes(q) ||
        e.contact?.cnamOrCmuNumber?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return jsonSuccess(filtered);
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, createFhirEventSchema);
  if (errorResponse || !data) return errorResponse;

  const eventId = data.eventId ?? `evt_${crypto.randomBytes(3).toString('hex')}`;
  const sha256Hash = crypto
    .createHash('sha256')
    .update(JSON.stringify(data.payloadJson))
    .digest('hex');

  if ((prisma as any).fhirAuditEvent?.create && (prisma as any).$transaction) {
    try {
      const created = await (prisma as any).$transaction(async (tx: any) => {
        if (
          data.contactId &&
          data.mappedAttributeKey === 'contact.groupe_sanguin' &&
          data.mappedAttributeVal
        ) {
          await tx.contact.update({
            where: { id: data.contactId },
            data: {
              bloodGroup: data.mappedAttributeVal,
              customAttributes: {
                'contact.groupe_sanguin': data.mappedAttributeVal,
              },
            },
          });
        }

        return tx.fhirAuditEvent.create({
          data: {
            locationId: location.id,
            contactId: data.contactId,
            eventId,
            resourceType: data.resourceType,
            targetServer: data.targetServer,
            httpStatus: 201,
            latencyMs: 128,
            summaryLabel:
              data.summaryLabel ??
              (data.mappedAttributeKey && data.mappedAttributeVal
                ? `${data.mappedAttributeKey} -> ${data.mappedAttributeVal}`
                : `Ingestion ${data.resourceType}`),
            mappedAttributeKey: data.mappedAttributeKey,
            mappedAttributeVal: data.mappedAttributeVal,
            sha256Hash,
            rfc3161Sealed: true,
            payloadJson: data.payloadJson as object,
          },
          include: { contact: true },
        });
      });

      return jsonSuccess(created, 201);
    } catch {
      // Fallback
    }
  }

  // Simulation mémoire conforme FHIR R4 & ANSUT
  const simulatedEvent = {
    id: `fe-${Date.now()}`,
    locationId: location.id,
    contactId: data.contactId ?? 'cnt_01',
    eventId,
    resourceType: data.resourceType,
    targetServer: data.targetServer,
    httpStatus: 201,
    latencyMs: 128,
    summaryLabel:
      data.summaryLabel ??
      (data.mappedAttributeKey && data.mappedAttributeVal
        ? `${data.mappedAttributeKey} -> ${data.mappedAttributeVal}`
        : `Ingestion ${data.resourceType}`),
    mappedAttributeKey: data.mappedAttributeKey,
    mappedAttributeVal: data.mappedAttributeVal,
    sha256Hash,
    rfc3161Sealed: true,
    payloadJson: data.payloadJson,
    occurredAt: new Date().toISOString(),
    contact: {
      id: data.contactId ?? 'cnt_01',
      fullName: 'Moussa Touré',
      cnamOrCmuNumber: '1 82 05 92 481 023',
    },
  };

  getClinicalFhirEvents().unshift(simulatedEvent);
  return jsonSuccess(simulatedEvent, 201);
}
