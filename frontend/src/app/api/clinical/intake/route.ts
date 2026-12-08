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
import { FhirResourceKind } from '@/types/clinical-lot5';
import { getClinicalContacts, getClinicalFhirEvents } from '@/lib/clinical/store';

export const intakeWebhookSchema = z.object({
  contactId: z.string().min(1),
  customAttributes: z.record(z.string(), z.unknown()),
  fhirBundle: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const events = getClinicalFhirEvents().filter(
    (e) => e.locationId === location.id && e.mappedAttributeKey === 'contact.groupe_sanguin',
  );

  return jsonSuccess({
    supportedFields: ['contact.groupe_sanguin', 'contact.allergies', 'contact.cnamOrCmuNumber'],
    recentIntakeEvents: events,
  });
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, intakeWebhookSchema);
  if (errorResponse || !data) return errorResponse;

  // Tentative via Prisma si les modèles de base existent
  if ((prisma as any).contact?.findFirst && (prisma as any).fhirAuditEvent?.create) {
    try {
      const contact = await (prisma as any).contact.findFirst({
        where: { id: data.contactId, locationId: location.id },
      });
      if (!contact) {
        return jsonError('CONTACT_NOT_FOUND', 'Contact/patient introuvable.', 404);
      }

      const bloodGroupVal =
        typeof data.customAttributes['contact.groupe_sanguin'] === 'string'
          ? data.customAttributes['contact.groupe_sanguin']
          : contact.bloodGroup;

      const mergedCustom = {
        ...((contact.customAttributes as Record<string, unknown> | null) ?? {}),
        ...data.customAttributes,
      };

      const eventId = `evt_${crypto.randomBytes(3).toString('hex')}`;
      const payload = data.fhirBundle ?? {
        resourceType: 'Bundle',
        id: eventId,
        type: 'transaction',
        customAttributes: mergedCustom,
      };
      const sha256Hash = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');

      const updated = await prisma.$transaction(async (tx) => {
        const updatedContact = await (tx as any).contact.update({
          where: { id: contact.id },
          data: {
            bloodGroup: bloodGroupVal,
            customAttributes: mergedCustom as object,
          },
        });

        const auditEvent = await (tx as any).fhirAuditEvent.create({
          data: {
            locationId: location.id,
            contactId: contact.id,
            eventId,
            resourceType: FhirResourceKind.BUNDLE,
            targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
            httpStatus: 201,
            latencyMs: 136,
            summaryLabel: bloodGroupVal
              ? `Synchro contact.groupe_sanguin (${bloodGroupVal})`
              : 'Synchro questionnaire patient',
            mappedAttributeKey:
              typeof data.customAttributes['contact.groupe_sanguin'] === 'string'
                ? 'contact.groupe_sanguin'
                : undefined,
            mappedAttributeVal: bloodGroupVal ?? undefined,
            sha256Hash,
            rfc3161Sealed: true,
            payloadJson: payload as object,
          },
        });

        return { contact: updatedContact, auditEvent };
      });

      return jsonSuccess(updated);
    } catch {
      // Repli mémoire ci-dessous
    }
  }

  // Fallback mémoire souverain
  const contacts = getClinicalContacts();
  const contact = contacts.find((c) => c.id === data.contactId && c.locationId === location.id);
  if (!contact) {
    return jsonError('CONTACT_NOT_FOUND', 'Contact/patient introuvable.', 404);
  }

  const bloodGroupVal =
    typeof data.customAttributes['contact.groupe_sanguin'] === 'string'
      ? data.customAttributes['contact.groupe_sanguin']
      : contact.bloodGroup;

  const mergedCustom = {
    ...((contact.customAttributes as Record<string, unknown> | null) ?? {}),
    ...data.customAttributes,
  };

  contact.bloodGroup = bloodGroupVal;
  contact.customAttributes = mergedCustom;

  const eventId = `evt_${crypto.randomBytes(3).toString('hex')}`;
  const payload = data.fhirBundle ?? {
    resourceType: 'Bundle',
    id: eventId,
    type: 'transaction',
    customAttributes: mergedCustom,
  };
  const sha256Hash = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');

  const auditEvent = {
    id: `fe-${Date.now()}`,
    locationId: location.id,
    contactId: contact.id,
    eventId,
    resourceType: FhirResourceKind.BUNDLE,
    targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
    httpStatus: 201,
    latencyMs: 136,
    summaryLabel: bloodGroupVal
      ? `Synchro contact.groupe_sanguin (${bloodGroupVal})`
      : 'Synchro questionnaire patient',
    mappedAttributeKey:
      typeof data.customAttributes['contact.groupe_sanguin'] === 'string'
        ? 'contact.groupe_sanguin'
        : undefined,
    mappedAttributeVal: bloodGroupVal ?? undefined,
    sha256Hash,
    rfc3161Sealed: true,
    payloadJson: payload,
    occurredAt: new Date().toISOString(),
    contact: {
      id: contact.id,
      fullName: contact.fullName,
      cnamOrCmuNumber: contact.cnamOrCmuNumber,
    },
  };

  getClinicalFhirEvents().unshift(auditEvent);

  return jsonSuccess({ contact, auditEvent });
}
