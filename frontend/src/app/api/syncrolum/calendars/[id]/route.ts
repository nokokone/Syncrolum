export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const UpdateCalendarSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().max(5000).optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),
  color: z.string().optional(),
  type: z
    .enum([
      'PERSONAL_BOOKING',
      'ROUND_ROBIN',
      'CLASS_BOOKING',
      'COLLECTIVE_BOOKING',
      'EVENT_CALENDAR',
      'SERVICE_BOOKING',
    ])
    .optional(),
  groupId: z.string().optional().nullable(),
  scheduleId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),

  invitationTitle: z.string().optional(),
  meetingIntervalMinutes: z.number().int().min(5).max(480).optional(),
  durationsMinutes: z.array(z.number().int()).optional(),
  minNoticeHours: z.number().int().min(0).max(720).optional(),
  dateRangeDays: z.number().int().min(1).max(365).optional(),
  countAvailableDaysOnly: z.boolean().optional(),
  preBufferMinutes: z.number().int().min(0).max(120).optional(),
  postBufferMinutes: z.number().int().min(0).max(120).optional(),
  maxBookingsPerDay: z.number().int().min(1).optional().nullable(),
  maxBookingsPerSlot: z.number().int().min(1).optional(),
  lookBusyPercentage: z.number().int().min(0).max(50).optional(),

  formId: z.string().optional().nullable(),
  widgetOrder: z.enum(['DATE_FIRST', 'FORM_FIRST']).optional(),
  stickyContactEnabled: z.boolean().optional(),
  consentBoxEnabled: z.boolean().optional(),
  consentText: z.string().optional().nullable(),
  guestPolicy: z.enum(['DISABLED', 'COUNT_ONLY', 'COLLECT_DETAILS']).optional(),
  isGuestRequired: z.boolean().optional(),
  confirmationType: z.enum(['THANK_YOU', 'REDIRECT_URL']).optional(),
  confirmationMessage: z.string().optional().nullable(),
  redirectUrl: z.string().url().optional().nullable(),
  metaPixelId: z.string().optional().nullable(),
  autoConfirm: z.boolean().optional(),

  paymentRequired: z.boolean().optional(),
  paymentEnvironment: z.enum(['TEST', 'LIVE']).optional(),
  chargeStrategy: z.enum(['UPFRONT', 'CARD_ON_FILE']).optional(),
  totalPriceCents: z.number().int().min(0).optional(),
  currency: z.string().optional(),
  depositType: z.enum(['FIXED_AMOUNT', 'PERCENTAGE']).optional().nullable(),
  depositValue: z.number().int().optional().nullable(),

  themeStyle: z.enum(['NEO', 'CLASSIC']).optional(),
  coverImageUrl: z.string().url().optional().nullable(),
  primaryColor: z.string().optional(),
  backgroundColor: z.string().optional(),
  buttonText: z.string().optional(),
  customCss: z.string().optional().nullable(),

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
    .optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const calendar = await prisma.calendar.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        group: true,
        schedule: {
          include: {
            days: true,
            overrides: true,
          },
        },
        staff: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        },
        rooms: { include: { room: true } },
        equipment: { include: { equipment: true } },
      },
    });

    if (!calendar) return jsonError('CALENDAR_NOT_FOUND', 404);
    return NextResponse.json({ calendar });
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateCalendarSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const existing = await prisma.calendar.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('CALENDAR_NOT_FOUND', 404);

    // Si le slug est modifié, vérifier l'unicité
    if (d.slug && d.slug !== existing.slug) {
      const slugClash = await prisma.calendar.findUnique({
        where: {
          organizationId_slug: {
            organizationId: auth.organizationId,
            slug: d.slug,
          },
        },
      });
      if (slugClash) return jsonError('SLUG_ALREADY_EXISTS', 409);
    }

    // Mise à jour transactionnelle du calendrier et des staff members
    const updated = await prisma.$transaction(async (tx) => {
      if (d.staff) {
        await tx.calendarStaffMember.deleteMany({
          where: { calendarId: id },
        });
        await tx.calendarStaffMember.createMany({
          data: d.staff.map((s) => ({
            calendarId: id,
            userId: s.userId,
            priority: s.priority,
            locationType: s.locationType,
            locationUrl: s.locationUrl ?? null,
            phoneOrAddress: s.phoneOrAddress ?? null,
            customLabel: s.customLabel ?? null,
          })),
        });
      }

      return tx.calendar.update({
        where: { id },
        data: {
          ...(d.name !== undefined && { name: d.name }),
          ...(d.slug !== undefined && { slug: d.slug }),
          ...(d.description !== undefined && { description: d.description }),
          ...(d.logoUrl !== undefined && { logoUrl: d.logoUrl }),
          ...(d.color !== undefined && { color: d.color, colorHex: d.color }),
          ...(d.type !== undefined && { type: d.type }),
          ...(d.groupId !== undefined && { groupId: d.groupId }),
          ...(d.scheduleId !== undefined && { scheduleId: d.scheduleId }),
          ...(d.isActive !== undefined && {
            isActive: d.isActive,
            status: d.isActive ? 'ACTIVE' : 'INACTIVE',
          }),

          ...(d.invitationTitle !== undefined && {
            invitationTitle: d.invitationTitle,
            inviteTitleTpl: d.invitationTitle,
          }),
          ...(d.meetingIntervalMinutes !== undefined && {
            meetingIntervalMinutes: d.meetingIntervalMinutes,
          }),
          ...(d.durationsMinutes !== undefined && { durationsMinutesJson: d.durationsMinutes }),
          ...(d.minNoticeHours !== undefined && { minNoticeHours: d.minNoticeHours }),
          ...(d.dateRangeDays !== undefined && { dateRangeDays: d.dateRangeDays }),
          ...(d.countAvailableDaysOnly !== undefined && {
            countAvailableDaysOnly: d.countAvailableDaysOnly,
          }),
          ...(d.preBufferMinutes !== undefined && { preBufferMinutes: d.preBufferMinutes }),
          ...(d.postBufferMinutes !== undefined && { postBufferMinutes: d.postBufferMinutes }),
          ...(d.maxBookingsPerDay !== undefined && { maxBookingsPerDay: d.maxBookingsPerDay }),
          ...(d.maxBookingsPerSlot !== undefined && { maxBookingsPerSlot: d.maxBookingsPerSlot }),
          ...(d.lookBusyPercentage !== undefined && { lookBusyPercentage: d.lookBusyPercentage }),

          ...(d.formId !== undefined && { formId: d.formId }),
          ...(d.widgetOrder !== undefined && { widgetOrder: d.widgetOrder }),
          ...(d.stickyContactEnabled !== undefined && {
            stickyContactEnabled: d.stickyContactEnabled,
          }),
          ...(d.consentBoxEnabled !== undefined && { consentBoxEnabled: d.consentBoxEnabled }),
          ...(d.consentText !== undefined && { consentText: d.consentText }),
          ...(d.guestPolicy !== undefined && { guestPolicy: d.guestPolicy }),
          ...(d.isGuestRequired !== undefined && { isGuestRequired: d.isGuestRequired }),
          ...(d.confirmationType !== undefined && { confirmationType: d.confirmationType }),
          ...(d.confirmationMessage !== undefined && {
            confirmationMessage: d.confirmationMessage,
          }),
          ...(d.redirectUrl !== undefined && { redirectUrl: d.redirectUrl }),
          ...(d.metaPixelId !== undefined && { metaPixelId: d.metaPixelId }),
          ...(d.autoConfirm !== undefined && { autoConfirm: d.autoConfirm }),

          ...(d.paymentRequired !== undefined && { paymentRequired: d.paymentRequired }),
          ...(d.paymentEnvironment !== undefined && { paymentEnvironment: d.paymentEnvironment }),
          ...(d.chargeStrategy !== undefined && { chargeStrategy: d.chargeStrategy }),
          ...(d.totalPriceCents !== undefined && { totalPriceCents: d.totalPriceCents }),
          ...(d.currency !== undefined && { currency: d.currency }),
          ...(d.depositType !== undefined && { depositType: d.depositType }),
          ...(d.depositValue !== undefined && { depositValue: d.depositValue }),

          ...(d.themeStyle !== undefined && { themeStyle: d.themeStyle }),
          ...(d.coverImageUrl !== undefined && { coverImageUrl: d.coverImageUrl }),
          ...(d.primaryColor !== undefined && { primaryColor: d.primaryColor }),
          ...(d.backgroundColor !== undefined && { backgroundColor: d.backgroundColor }),
          ...(d.buttonText !== undefined && { buttonText: d.buttonText }),
          ...(d.customCss !== undefined && { customCss: d.customCss }),
        },
        include: {
          staff: true,
          group: true,
          schedule: true,
        },
      });
    });

    return NextResponse.json({ ok: true, calendar: updated });
  });
}

export const PATCH = PUT;

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.calendar.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('CALENDAR_NOT_FOUND', 404);

    await prisma.calendar.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}
