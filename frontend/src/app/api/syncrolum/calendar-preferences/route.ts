export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

const UpdatePreferencesSchema = z.object({
  // Account preferences
  weekStartsOn: z.enum(['SUNDAY', 'MONDAY']).optional(),
  serviceMenuEnabled: z.boolean().optional(),
  roomsEnabled: z.boolean().optional(),
  equipmentEnabled: z.boolean().optional(),
  widgetLanguage: z.string().default('fr').optional(),
  timeFormat: z.enum(['12H', '24H']).default('24H').optional(),
  hideEventDetailsPrivate: z.boolean().optional(),

  // User personal preferences
  meetingLocation: z.string().optional(),
  customMeetingLocation: z.string().optional(),
  userTimezone: z.string().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let accountPrefs = await prisma.calendarAccountPreferences.findUnique({
      where: { organizationId: auth.organizationId },
    });

    if (!accountPrefs) {
      accountPrefs = await prisma.calendarAccountPreferences.create({
        data: {
          organizationId: auth.organizationId,
          weekStartsOn: 'SUNDAY',
          serviceMenuEnabled: true,
          roomsEnabled: true,
          equipmentEnabled: true,
          widgetLanguage: 'fr',
          timeFormat: '24H',
          hideEventDetailsPrivate: false,
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { id: true, name: true, email: true },
    });

    return NextResponse.json({
      accountPreferences: accountPrefs,
      userPreferences: {
        userId: auth.userId,
        name: user?.name,
        meetingLocation: 'CUSTOM',
        customMeetingLocation: '',
        userTimezone: 'Africa/Abidjan',
      },
    });
  });
}

export async function PUT(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const accountPrefs = await prisma.calendarAccountPreferences.upsert({
      where: { organizationId: auth.organizationId },
      update: {
        ...(d.weekStartsOn !== undefined && { weekStartsOn: d.weekStartsOn }),
        ...(d.serviceMenuEnabled !== undefined && { serviceMenuEnabled: d.serviceMenuEnabled }),
        ...(d.roomsEnabled !== undefined && { roomsEnabled: d.roomsEnabled }),
        ...(d.equipmentEnabled !== undefined && { equipmentEnabled: d.equipmentEnabled }),
        ...(d.widgetLanguage !== undefined && { widgetLanguage: d.widgetLanguage }),
        ...(d.timeFormat !== undefined && { timeFormat: d.timeFormat }),
        ...(d.hideEventDetailsPrivate !== undefined && {
          hideEventDetailsPrivate: d.hideEventDetailsPrivate,
        }),
      },
      create: {
        organizationId: auth.organizationId,
        weekStartsOn: d.weekStartsOn || 'SUNDAY',
        serviceMenuEnabled: d.serviceMenuEnabled ?? true,
        roomsEnabled: d.roomsEnabled ?? true,
        equipmentEnabled: d.equipmentEnabled ?? true,
        widgetLanguage: d.widgetLanguage || 'fr',
        timeFormat: d.timeFormat || '24H',
        hideEventDetailsPrivate: d.hideEventDetailsPrivate ?? false,
      },
    });

    return NextResponse.json({
      ok: true,
      accountPreferences: accountPrefs,
      userPreferences: {
        userId: auth.userId,
        meetingLocation: d.meetingLocation || 'CUSTOM',
        customMeetingLocation: d.customMeetingLocation || '',
        userTimezone: d.userTimezone || 'Africa/Abidjan',
      },
    });
  });
}
