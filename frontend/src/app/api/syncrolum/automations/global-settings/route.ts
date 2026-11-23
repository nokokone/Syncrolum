/* eslint-disable @typescript-eslint/no-explicit-any */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const pauseScheduleSchema = z.object({
  id: z.string().default(() => Math.random().toString(36).substring(2, 9)),
  name: z.string().trim().max(100).optional().default('Pause planifiée'),
  startAt: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Date de début invalide',
  }),
  endAt: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Date de fin invalide',
  }),
  annually: z.boolean().default(false),
  workflowIds: z.array(z.string()).default([]), // tableau vide = tous les workflows
});

const patchSettingsSchema = z.object({
  errorNotifyEnabled: z.boolean().optional(),
  errorNotifyUserIds: z.array(z.string()).optional(),
  errorNotifyExtraEmails: z.array(z.string().email('Email invalide')).optional(),
  pauseSchedulesJson: z
    .array(pauseScheduleSchema)
    .max(15, 'Maximum 15 plages de pause autorisées')
    .optional(),
});

const MAX_DURATION_MS = 15 * 24 * 60 * 60 * 1000; // 15 jours max par plage

function validatePauseSchedules(schedules: z.infer<typeof pauseScheduleSchema>[]) {
  if (schedules.length > 15) {
    return 'Le nombre maximal de plages de pause est de 15.';
  }

  // Convertir et trier par startAt
  const parsed = schedules.map((s) => ({
    ...s,
    startTime: new Date(s.startAt).getTime(),
    endTime: new Date(s.endAt).getTime(),
  }));

  for (const s of parsed) {
    if (s.endTime <= s.startTime) {
      return `La date de fin doit être postérieure à la date de début (${s.name}).`;
    }
    if (s.endTime - s.startTime > MAX_DURATION_MS) {
      return `La durée d'une plage de pause ne peut pas dépasser 15 jours consécutifs (${s.name}).`;
    }
  }

  // Vérification des chevauchements (sans chevauchement permis)
  parsed.sort((a, b) => a.startTime - b.startTime);
  for (let i = 1; i < parsed.length; i++) {
    const prev = parsed[i - 1]!;
    const curr = parsed[i]!;
    if (curr.startTime < prev.endTime) {
      return `Les plages de pause ne doivent pas se chevaucher : "${prev.name}" et "${curr.name}".`;
    }
  }

  return null;
}

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  let settings = await prisma.automationGlobalSettings.findUnique({
    where: { organizationId: gate.organizationId },
  });

  if (!settings) {
    // Initialiser les paramètres par défaut
    settings = await prisma.automationGlobalSettings.create({
      data: {
        organizationId: gate.organizationId,
        errorNotifyEnabled: true,
        errorNotifyUserIds: [],
        errorNotifyExtraEmails: [],
        pauseSchedulesJson: [],
      },
    });
  }

  return NextResponse.json({ ok: true, settings });
}

export async function PATCH(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = patchSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const dataToUpdate: any = {};

  if (parsed.data.errorNotifyEnabled !== undefined) {
    dataToUpdate.errorNotifyEnabled = parsed.data.errorNotifyEnabled;
  }
  if (parsed.data.errorNotifyUserIds !== undefined) {
    dataToUpdate.errorNotifyUserIds = parsed.data.errorNotifyUserIds;
  }
  if (parsed.data.errorNotifyExtraEmails !== undefined) {
    dataToUpdate.errorNotifyExtraEmails = parsed.data.errorNotifyExtraEmails;
  }
  if (parsed.data.pauseSchedulesJson !== undefined) {
    const validationError = validatePauseSchedules(parsed.data.pauseSchedulesJson);
    if (validationError) {
      return NextResponse.json(
        { error: 'INVALID_PAUSE_SCHEDULES', message: validationError },
        { status: 400 },
      );
    }
    dataToUpdate.pauseSchedulesJson = parsed.data.pauseSchedulesJson;
  }

  const settings = await prisma.automationGlobalSettings.upsert({
    where: { organizationId: gate.organizationId },
    create: {
      organizationId: gate.organizationId,
      errorNotifyEnabled: dataToUpdate.errorNotifyEnabled ?? true,
      errorNotifyUserIds: dataToUpdate.errorNotifyUserIds ?? [],
      errorNotifyExtraEmails: dataToUpdate.errorNotifyExtraEmails ?? [],
      pauseSchedulesJson: dataToUpdate.pauseSchedulesJson ?? [],
    },
    update: dataToUpdate,
  });

  return NextResponse.json({ ok: true, settings });
}
