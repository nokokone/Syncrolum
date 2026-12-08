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
import { CommercialStage } from '@/types/clinical-lot5';

const createOpportunitySchema = z.object({
  pipelineId: z.string().default('pipe_abj_crm_01'),
  contactId: z.string().optional(),
  title: z.string().min(2),
  amountXof: z.number().nonnegative(),
  stage: z.nativeEnum(CommercialStage).default(CommercialStage.NEW_LEAD),
  tags: z.array(z.string()).optional(),
  ownerName: z.string().optional(),
  lastActivityLabel: z.string().optional(),
});

const patchOpportunitySchema = z.object({
  id: z.string().min(1),
  stage: z.nativeEnum(CommercialStage).optional(),
  status: z.enum(['OPEN', 'WON', 'LOST']).optional(),
  amountXof: z.number().nonnegative().optional(),
});

// Cache mémoire local pour les tests et démos interactives
const MEMORY_OPPORTUNITIES: any[] = [
  {
    id: 'opp-1',
    locationId: 'loc_abj_med_01',
    pipelineId: 'pipe_abj_crm_01',
    title: 'Pack SaaS Agence — Clinique Ivoire',
    amountXof: BigInt(1500000),
    stage: 'NEW_LEAD',
    status: 'OPEN',
    tags: ['Santé', 'VIP Client'],
    ownerName: 'Dr. C. Yao',
    lastActivityLabel: 'Créé il y a 2h',
    contact: {
      id: 'cnt_01',
      fullName: 'Dr. Christian Yao',
      phoneE164: '+22501020304',
      email: 'direction@clinique-gb.ci',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'opp-2',
    locationId: 'loc_abj_med_01',
    pipelineId: 'pipe_abj_crm_01',
    title: 'ERP Transport & Suivi Flotte SMS',
    amountXof: BigInt(2800000),
    stage: 'QUALIFIED',
    status: 'OPEN',
    tags: ['Flotte', 'Logistique'],
    ownerName: 'J. Kouassi',
    lastActivityLabel: 'Rappel téléphonique prévu',
    contact: {
      id: 'cnt_02',
      fullName: 'Jean-Marc Kouassi',
      phoneE164: '+22505123488',
      email: 'jm.kouassi@westlogistics.ci',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'opp-3',
    locationId: 'loc_abj_med_01',
    pipelineId: 'pipe_abj_crm_01',
    title: 'Tunnel Webinaire & Closing IA',
    amountXof: BigInt(3500000),
    stage: 'PROPOSAL_SENT',
    status: 'OPEN',
    tags: ['Agro', 'Webinaire'],
    ownerName: 'A. Traoré',
    lastActivityLabel: 'Devis envoyé par WhatsApp',
    contact: {
      id: 'cnt_03',
      fullName: 'Awa Traoré',
      phoneE164: '+22507489211',
      email: 'a.traore@synergie-agro.ci',
    },
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'opp-4',
    locationId: 'loc_abj_med_01',
    pipelineId: 'pipe_abj_crm_01',
    title: 'Déploiement Multi-Tenants 28 Sous-Comptes',
    amountXof: BigInt(4000000),
    stage: 'NEGOTIATION_CLOSING',
    status: 'OPEN',
    tags: ['Agence', 'Grand Compte'],
    ownerName: 'K. Mensah',
    lastActivityLabel: 'Signature en attente',
    contact: {
      id: 'cnt_04',
      fullName: 'Koffi Mensah',
      phoneE164: '+22890124578',
      email: 'k.mensah@agrotechtogo.tg',
    },
    updatedAt: new Date().toISOString(),
  },
];

export async function GET(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const pipelineId = req.nextUrl.searchParams.get('pipelineId')?.trim() || 'pipe_abj_crm_01';

  if ((prisma as any).opportunity?.findMany) {
    try {
      const items = await (prisma as any).opportunity.findMany({
        where: {
          OR: [{ locationId: location.id }, { organizationId: location.id }],
          pipelineId,
        },
        include: { contact: true },
        orderBy: { updatedAt: 'desc' },
      });
      if (items && items.length > 0) {
        return jsonSuccess(items);
      }
    } catch {
      // Fallback
    }
  }

  const filtered = MEMORY_OPPORTUNITIES.filter((o) => o.pipelineId === pipelineId);
  return jsonSuccess(filtered);
}

export async function POST(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, createOpportunitySchema);
  if (errorResponse || !data) return errorResponse;

  try {
    const created = await (prisma as any).opportunity.create({
      data: {
        locationId: location.id,
        pipelineId: data.pipelineId,
        contactId: data.contactId,
        title: data.title,
        amountXof: BigInt(Math.round(data.amountXof)),
        stage: data.stage,
        tags: data.tags ?? [],
        ownerName: data.ownerName,
        lastActivityLabel: data.lastActivityLabel ?? "À l'instant",
      },
    });
    return jsonSuccess(created, 201);
  } catch {
    const newItem = {
      id: `opp-${Date.now()}`,
      locationId: location.id,
      pipelineId: data.pipelineId,
      contactId: data.contactId,
      title: data.title,
      amountXof: BigInt(Math.round(data.amountXof)),
      stage: data.stage,
      status: 'OPEN',
      tags: data.tags ?? [],
      ownerName: data.ownerName,
      lastActivityLabel: data.lastActivityLabel ?? "À l'instant",
      updatedAt: new Date().toISOString(),
    };
    MEMORY_OPPORTUNITIES.unshift(newItem);
    return jsonSuccess(newItem, 201);
  }
}

export async function PATCH(req: NextRequest) {
  const authError = await requireClinicalAuth(req);
  if (authError) return authError;
  const location = await resolveLocation(req);
  if (!location) {
    return jsonError('LOCATION_NOT_FOUND', 'Sous-compte introuvable.', 404);
  }

  const { data, errorResponse } = await parseBody(req, patchOpportunitySchema);
  if (errorResponse || !data) return errorResponse;

  try {
    const existing = await (prisma as any).opportunity.findFirst({
      where: {
        id: data.id,
        OR: [{ locationId: location.id }, { organizationId: location.id }],
      },
    });
    if (existing) {
      const updated = await (prisma as any).opportunity.update({
        where: { id: existing.id },
        data: {
          ...(data.stage ? { stage: data.stage } : {}),
          ...(data.status ? { status: data.status } : {}),
          ...(typeof data.amountXof === 'number'
            ? { amountXof: BigInt(Math.round(data.amountXof)) }
            : {}),
          lastActivityLabel: "Mis à jour à l'instant",
        },
      });
      return jsonSuccess(updated);
    }
  } catch {
    // Fallback
  }

  const idx = MEMORY_OPPORTUNITIES.findIndex((o) => o.id === data.id);
  if (idx === -1) {
    return jsonError('NOT_FOUND', 'Opportunité introuvable.', 404);
  }

  const existingMem = MEMORY_OPPORTUNITIES[idx];
  const updatedMem = {
    ...existingMem,
    ...(data.stage ? { stage: data.stage } : {}),
    ...(data.status ? { status: data.status } : {}),
    ...(typeof data.amountXof === 'number'
      ? { amountXof: BigInt(Math.round(data.amountXof)) }
      : {}),
    lastActivityLabel: "Mis à jour à l'instant",
    updatedAt: new Date().toISOString(),
  };
  MEMORY_OPPORTUNITIES[idx] = updatedMem;

  return jsonSuccess(updatedMem);
}
