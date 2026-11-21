export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateCalendarSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Le slug doit être en minuscules avec des tirets'),
  description: z.string().max(5000).optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),
  color: z.string().default('#3B82F6'),
  type: z
    .enum([
      'PERSONAL_BOOKING',
      'ROUND_ROBIN',
      'CLASS_BOOKING',
      'COLLECTIVE_BOOKING',
      'EVENT_CALENDAR',
      'SERVICE_BOOKING',
    ])
    .default('PERSONAL_BOOKING'),
  groupId: z.string().optional().nullable(),
  scheduleId: z.string().optional().nullable(),

  // Basic details
  invitationTitle: z.string().default('{{contact.name}} — Entretien Syncrolum'),

  // Booking rules
  meetingIntervalMinutes: z.number().int().min(5).max(480).default(30),
  durationsMinutes: z.array(z.number().int()).default([30]),
  minNoticeHours: z.number().int().min(0).max(720).default(2),
  dateRangeDays: z.number().int().min(1).max(365).default(14),
  countAvailableDaysOnly: z.boolean().default(true),
  preBufferMinutes: z.number().int().min(0).max(120).default(0),
  postBufferMinutes: z.number().int().min(0).max(120).default(0),
  maxBookingsPerDay: z.number().int().min(1).optional().nullable(),
  maxBookingsPerSlot: z.number().int().min(1).default(1),
  lookBusyPercentage: z.number().int().min(0).max(50).default(0),

  // Form & confirmation
  formId: z.string().optional().nullable(),
  widgetOrder: z.enum(['DATE_FIRST', 'FORM_FIRST']).default('DATE_FIRST'),
  stickyContactEnabled: z.boolean().default(true),
  consentBoxEnabled: z.boolean().default(true),
  consentText: z.string().optional().nullable(),
  guestPolicy: z.enum(['DISABLED', 'COUNT_ONLY', 'COLLECT_DETAILS']).default('DISABLED'),
  isGuestRequired: z.boolean().default(false),
  confirmationType: z.enum(['THANK_YOU', 'REDIRECT_URL']).default('THANK_YOU'),
  confirmationMessage: z.string().optional().nullable(),
  redirectUrl: z.string().url().optional().nullable(),
  metaPixelId: z.string().optional().nullable(),
  autoConfirm: z.boolean().default(true),

  // Payments (Bictorys XOF + Stripe)
  paymentRequired: z.boolean().default(false),
  paymentEnvironment: z.enum(['TEST', 'LIVE']).default('TEST'),
  chargeStrategy: z.enum(['UPFRONT', 'CARD_ON_FILE']).default('UPFRONT'),
  totalPriceCents: z.number().int().min(0).default(0),
  currency: z.string().default('XOF'),
  depositType: z.enum(['FIXED_AMOUNT', 'PERCENTAGE']).optional().nullable(),
  depositValue: z.number().int().optional().nullable(),

  // Appearance
  themeStyle: z.enum(['NEO', 'CLASSIC']).default('NEO'),
  coverImageUrl: z.string().url().optional().nullable(),
  primaryColor: z.string().default('#2563EB'),
  backgroundColor: z.string().default('#FFFFFF'),
  buttonText: z.string().default('Confirmer le rendez-vous'),
  customCss: z.string().optional().nullable(),

  // Staff assignments
  staff: z
    .array(
      z.object({
        userId: z.string(),
        priority: z.number().int().min(1).max(10).default(1),
        locationType: z.string().default('GOOGLE_MEET'),
        locationUrl: z.string().optional().nullable(),
        phoneOrAddress: z.string().optional().nullable(),
        customLabel: z.string().optional().nullable(),
      }),
    )
    .optional()
    .default([]),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const groupId = searchParams.get('groupId');
    const search = searchParams.get('search');

    const where: Prisma.CalendarWhereInput = {
      organizationId: auth.organizationId,
    };

    if (status) {
      if (status === 'ACTIVE' || status === 'INACTIVE') {
        where.status = status;
      }
    }

    if (type) {
      where.type = type;
    }

    if (groupId) {
      where.groupId = groupId === 'null' ? null : groupId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const calendars = await prisma.calendar.findMany({
      where,
      include: {
        group: { select: { id: true, name: true, slug: true } },
        schedule: { select: { id: true, name: true, timezone: true } },
        staff: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        },
        _count: {
          select: { appointments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items: calendars });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateCalendarSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    // Vérifier l'unicité du slug au sein de l'organisation
    const existing = await prisma.calendar.findUnique({
      where: {
        organizationId_slug: {
          organizationId: auth.organizationId,
          slug: d.slug,
        },
      },
    });

    if (existing) {
      return jsonError('SLUG_ALREADY_EXISTS', 409);
    }

    // Créer le calendrier et ses assignations staff
    const calendar = await prisma.calendar.create({
      data: {
        organizationId: auth.organizationId,
        groupId: d.groupId ?? null,
        scheduleId: d.scheduleId ?? null,
        name: d.name,
        slug: d.slug,
        description: d.description ?? null,
        logoUrl: d.logoUrl ?? null,
        color: d.color,
        colorHex: d.color,
        type: d.type,
        status: 'ACTIVE',
        invitationTitle: d.invitationTitle,
        inviteTitleTpl: d.invitationTitle,

        meetingIntervalMinutes: d.meetingIntervalMinutes,
        durationsMinutesJson: d.durationsMinutes,
        minNoticeHours: d.minNoticeHours,
        dateRangeDays: d.dateRangeDays,
        countAvailableDaysOnly: d.countAvailableDaysOnly,
        preBufferMinutes: d.preBufferMinutes,
        postBufferMinutes: d.postBufferMinutes,
        maxBookingsPerDay: d.maxBookingsPerDay ?? null,
        maxBookingsPerSlot: d.maxBookingsPerSlot,
        lookBusyPercentage: d.lookBusyPercentage,
        bookingRulesJson: {
          meetingIntervalMinutes: d.meetingIntervalMinutes,
          durationsMinutes: d.durationsMinutes,
          minNoticeHours: d.minNoticeHours,
          dateRangeDays: d.dateRangeDays,
          preBufferMinutes: d.preBufferMinutes,
          postBufferMinutes: d.postBufferMinutes,
          maxBookingsPerDay: d.maxBookingsPerDay ?? null,
          lookBusyPercentage: d.lookBusyPercentage,
        },

        formId: d.formId ?? null,
        widgetOrder: d.widgetOrder,
        stickyContactEnabled: d.stickyContactEnabled,
        consentBoxEnabled: d.consentBoxEnabled,
        consentText: d.consentText ?? null,
        guestPolicy: d.guestPolicy,
        isGuestRequired: d.isGuestRequired,
        confirmationType: d.confirmationType,
        confirmationMessage: d.confirmationMessage ?? null,
        redirectUrl: d.redirectUrl ?? null,
        metaPixelId: d.metaPixelId ?? null,
        autoConfirm: d.autoConfirm,
        formConfigJson: {
          stickyContactEnabled: d.stickyContactEnabled,
          consentBoxEnabled: d.consentBoxEnabled,
          consentText: d.consentText ?? null,
          confirmationType: d.confirmationType,
          confirmationMessage: d.confirmationMessage ?? null,
          redirectUrl: d.redirectUrl ?? null,
        },

        paymentRequired: d.paymentRequired,
        paymentEnvironment: d.paymentEnvironment,
        chargeStrategy: d.chargeStrategy,
        totalPriceCents: d.totalPriceCents,
        currency: d.currency,
        depositType: d.depositType ?? null,
        depositValue: d.depositValue ?? null,
        paymentConfigJson: {
          paymentRequired: d.paymentRequired,
          totalPriceCents: d.totalPriceCents,
          currency: d.currency,
          depositType: d.depositType ?? null,
          depositValue: d.depositValue ?? null,
        },

        themeStyle: d.themeStyle,
        coverImageUrl: d.coverImageUrl ?? null,
        primaryColor: d.primaryColor,
        backgroundColor: d.backgroundColor,
        buttonText: d.buttonText,
        customCss: d.customCss ?? null,
        appearanceJson: {
          themeStyle: d.themeStyle,
          primaryColor: d.primaryColor,
          buttonText: d.buttonText,
        },

        staff: {
          create: (d.staff.length > 0
            ? d.staff
            : [{ userId: auth.userId, priority: 1, locationType: 'GOOGLE_MEET' }]
          ).map((s) => ({
            userId: s.userId,
            priority: s.priority,
            locationType: s.locationType,
            locationUrl: s.locationUrl ?? null,
            phoneOrAddress: s.phoneOrAddress ?? null,
            customLabel: s.customLabel ?? null,
          })),
        },
      },
      include: {
        staff: true,
        group: true,
        schedule: true,
      },
    });

    return NextResponse.json({ ok: true, calendar }, { status: 201 });
  });
}
