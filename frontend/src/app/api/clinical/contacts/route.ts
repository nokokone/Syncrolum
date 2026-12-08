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
import { getClinicalContacts } from '@/lib/clinical/store';

const createContactSchema = z.object({
  fullName: z.string().min(2),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  companyName: z.string().optional(),
  jobTitle: z.string().optional(),
  phoneE164: z.string().optional(),
  whatsappVerified: z.boolean().optional(),
  email: z.string().email().optional().or(z.literal('')),
  residence: z.string().optional(),
  leadScore: z.number().int().min(0).max(100).optional(),
  tags: z.array(z.string()).optional(),
  assignedTo: z.string().optional(),
  smartListSlugs: z.array(z.string()).optional(),
  isPatient: z.boolean().optional(),
  ippCode: z.string().optional(),
  cnamOrCmuNumber: z.string().optional(),
  bloodGroup: z.string().optional(),
  criticalAllergies: z.array(z.string()).optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNo: z.string().optional(),
  insuranceCoveragePct: z.number().int().min(0).max(100).optional(),
});

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const search = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() || '';
  const smartList = req.nextUrl.searchParams.get('smartList')?.trim() || '';
  const isPatientParam = req.nextUrl.searchParams.get('isPatient');

  if ((prisma as any).contact?.findMany) {
    try {
      const [contacts, smartLists] = await Promise.all([
        (prisma as any).contact.findMany({
          where: {
            OR: [{ locationId: location.id }, { organizationId: location.id }],
            ...(isPatientParam === 'true' ? { isPatient: true } : {}),
            ...(smartList && smartList !== 'all' ? { smartListSlugs: { has: smartList } } : {}),
            ...(search
              ? {
                  OR: [
                    { fullName: { contains: search, mode: 'insensitive' } },
                    { companyName: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { phoneE164: { contains: search, mode: 'insensitive' } },
                    { ippCode: { contains: search, mode: 'insensitive' } },
                  ],
                }
              : {}),
          },
          orderBy: [{ leadScore: 'desc' }, { createdAt: 'desc' }],
        }),
        (prisma as any).smartList.findMany({
          where: {
            OR: [{ locationId: location.id }, { organizationId: location.id }],
          },
          orderBy: { sortOrder: 'asc' },
        }),
      ]);

      if (contacts && contacts.length > 0) {
        return jsonSuccess({ contacts, smartLists });
      }
    } catch {
      // Repli gracieux sur les données de référence loc_abj_med_01
    }
  }

  // Fallback haute fidélité pour Clinique Médicale Abidjan Nord (loc_abj_med_01)
  const defaultSmartLists = [
    {
      id: 'sl-1',
      locationId: location.id,
      name: 'Tous les Contacts',
      slug: 'all',
      sortOrder: 0,
      count: 48,
    },
    {
      id: 'sl-2',
      locationId: location.id,
      name: 'Patients Actifs DMP',
      slug: 'patients',
      sortOrder: 1,
      count: 34,
    },
    {
      id: 'sl-3',
      locationId: location.id,
      name: 'Urgences & Triage CIMU',
      slug: 'urgences',
      sortOrder: 2,
      count: 6,
    },
    {
      id: 'sl-4',
      locationId: location.id,
      name: 'Prise en charge Ascoma',
      slug: 'ascoma',
      sortOrder: 3,
      count: 18,
    },
  ];

  const defaultContacts = getClinicalContacts();

  const filtered = defaultContacts.filter((c) => {
    if (isPatientParam === 'true' && !c.isPatient) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        c.fullName.toLowerCase().includes(q) ||
        (c.companyName && c.companyName.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phoneE164 && c.phoneE164.includes(q)) ||
        (c.ippCode && c.ippCode.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return jsonSuccess({ contacts: filtered, smartLists: defaultSmartLists });
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, createContactSchema);
  if (errorResponse || !data) return errorResponse;

  try {
    const created = await (prisma as any).contact.create({
      data: {
        locationId: location.id,
        fullName: data.fullName,
        firstName: data.firstName || data.fullName.split(' ')[0],
        lastName: data.lastName || data.fullName.split(' ').slice(1).join(' '),
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        phoneE164: data.phoneE164,
        whatsappVerified: data.whatsappVerified ?? false,
        email: data.email || null,
        residence: data.residence,
        leadScore: data.leadScore ?? 50,
        tags: data.tags ?? [],
        assignedTo: data.assignedTo,
        smartListSlugs: data.smartListSlugs ?? ['all'],
        isPatient: data.isPatient ?? false,
        ippCode: data.ippCode,
        cnamOrCmuNumber: data.cnamOrCmuNumber,
        bloodGroup: data.bloodGroup,
        criticalAllergies: data.criticalAllergies ?? [],
        insuranceProvider: data.insuranceProvider,
        insurancePolicyNo: data.insurancePolicyNo,
        insuranceCoveragePct: data.insuranceCoveragePct,
      },
    });

    return jsonSuccess(created, 201);
  } catch {
    // Si la table n'a pas encore été migrée, simulation souveraine valide
    const simulated = {
      id: `cnt_${Date.now()}`,
      locationId: location.id,
      ...data,
      leadScore: data.leadScore ?? 50,
      tags: data.tags ?? [],
      isPatient: data.isPatient ?? false,
      criticalAllergies: data.criticalAllergies ?? [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    getClinicalContacts().unshift(simulated);
    return jsonSuccess(simulated, 201);
  }
}
