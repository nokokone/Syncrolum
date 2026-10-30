// GET  /api/syncrolum/booking-settings - current org's booking configuration
// PUT  /api/syncrolum/booking-settings - upsert
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const DaySchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  enabled: z.boolean(),
});

const WeeklySchema = z.object({
  monday: DaySchema,
  tuesday: DaySchema,
  wednesday: DaySchema,
  thursday: DaySchema,
  friday: DaySchema,
  saturday: DaySchema,
  sunday: DaySchema,
});

const Body = z.object({
  enabled: z.boolean().optional(),
  pageTitle: z.string().trim().max(200).nullable().optional(),
  pageDescription: z.string().trim().max(500).nullable().optional(),
  slotMinutes: z.number().int().min(5).max(240).optional(),
  bufferMinutes: z.number().int().min(0).max(120).optional(),
  maxDaysAhead: z.number().int().min(1).max(180).optional(),
  minHoursNotice: z.number().int().min(0).max(168).optional(),
  timezone: z.string().min(1).max(60).optional(),
  weekly: WeeklySchema.optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const settings = await prisma.bookingSettings.findUnique({
      where: { organizationId: auth.organizationId },
    });
    return NextResponse.json({ settings });
  });
}

export async function PUT(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;
    const data: Prisma.BookingSettingsUncheckedCreateInput = {
      organizationId: auth.organizationId,
    };
    if (d.enabled !== undefined) data.enabled = d.enabled;
    if (d.pageTitle !== undefined) data.pageTitle = d.pageTitle;
    if (d.pageDescription !== undefined) data.pageDescription = d.pageDescription;
    if (d.slotMinutes !== undefined) data.slotMinutes = d.slotMinutes;
    if (d.bufferMinutes !== undefined) data.bufferMinutes = d.bufferMinutes;
    if (d.maxDaysAhead !== undefined) data.maxDaysAhead = d.maxDaysAhead;
    if (d.minHoursNotice !== undefined) data.minHoursNotice = d.minHoursNotice;
    if (d.timezone !== undefined) data.timezone = d.timezone;
    if (d.weekly !== undefined) data.weekly = d.weekly as Prisma.InputJsonValue;
    const settings = await prisma.bookingSettings.upsert({
      where: { organizationId: auth.organizationId },
      create: data,
      update: data,
    });
    return NextResponse.json({ ok: true, settings });
  });
}
