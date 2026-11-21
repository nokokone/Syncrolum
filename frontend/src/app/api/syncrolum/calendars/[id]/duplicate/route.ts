export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const source = await prisma.calendar.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        staff: true,
      },
    });

    if (!source) {
      return jsonError('CALENDAR_NOT_FOUND', 404);
    }

    // Générer un slug unique
    let newSlug = `${source.slug}-copie`;
    const existing = await prisma.calendar.findFirst({
      where: { organizationId: auth.organizationId, slug: newSlug },
    });
    if (existing) {
      newSlug = `${source.slug}-copie-${Date.now().toString(36)}`;
    }

    const duplicated = await prisma.calendar.create({
      data: {
        organizationId: auth.organizationId,
        groupId: source.groupId,
        scheduleId: source.scheduleId,
        availabilityScheduleId: source.availabilityScheduleId,
        name: `${source.name} (Copie)`,
        slug: newSlug,
        description: source.description,
        logoUrl: source.logoUrl,
        coverImageUrl: source.coverImageUrl,
        color: source.color,
        colorHex: source.colorHex,
        type: source.type,
        status: 'ACTIVE',
        isActive: source.isActive,
        invitationTitle: source.invitationTitle,
        inviteTitleTpl: source.inviteTitleTpl,
        meetingIntervalMinutes: source.meetingIntervalMinutes,
        durationsMinutesJson: source.durationsMinutesJson ?? [30],
        minNoticeHours: source.minNoticeHours,
        dateRangeDays: source.dateRangeDays,
        countAvailableDaysOnly: source.countAvailableDaysOnly,
        preBufferMinutes: source.preBufferMinutes,
        postBufferMinutes: source.postBufferMinutes,
        maxBookingsPerDay: source.maxBookingsPerDay,
        maxBookingsPerSlot: source.maxBookingsPerSlot,
        lookBusyPercentage: source.lookBusyPercentage,
        ...(source.bookingRulesJson ? { bookingRulesJson: source.bookingRulesJson } : {}),
        formId: source.formId,
        widgetOrder: source.widgetOrder,
        stickyContactEnabled: source.stickyContactEnabled,
        consentBoxEnabled: source.consentBoxEnabled,
        consentText: source.consentText,
        guestPolicy: source.guestPolicy,
        isGuestRequired: source.isGuestRequired,
        confirmationType: source.confirmationType,
        confirmationMessage: source.confirmationMessage,
        redirectUrl: source.redirectUrl,
        metaPixelId: source.metaPixelId,
        autoConfirm: source.autoConfirm,
        ...(source.formConfigJson ? { formConfigJson: source.formConfigJson } : {}),
        paymentRequired: source.paymentRequired,
        paymentEnvironment: source.paymentEnvironment,
        chargeStrategy: source.chargeStrategy,
        totalPriceCents: source.totalPriceCents,
        currency: source.currency,
        depositType: source.depositType,
        depositValue: source.depositValue,
        promoCodesJson: source.promoCodesJson ?? [],
        ...(source.paymentConfigJson ? { paymentConfigJson: source.paymentConfigJson } : {}),
        themeStyle: source.themeStyle,
        primaryColor: source.primaryColor,
        backgroundColor: source.backgroundColor,
        buttonText: source.buttonText,
        customCss: source.customCss,
        ...(source.appearanceJson ? { appearanceJson: source.appearanceJson } : {}),
        clientPortalActive: source.clientPortalActive,
        rescheduleNoticeHours: source.rescheduleNoticeHours,
        cancelNoticeHours: source.cancelNoticeHours,
        autoAssignContact: source.autoAssignContact,
        ...(source.notificationsConfigJson
          ? { notificationsConfigJson: source.notificationsConfigJson }
          : {}),
        ...(source.notificationsJson ? { notificationsJson: source.notificationsJson } : {}),
        ...(source.policiesJson ? { policiesJson: source.policiesJson } : {}),
        staff: {
          create: source.staff.map((s) => ({
            userId: s.userId,
            priority: s.priority,
            locationType: s.locationType,
            locationUrl: s.locationUrl,
            phoneOrAddress: s.phoneOrAddress,
            customLabel: s.customLabel,
          })),
        },
      },
      include: {
        staff: true,
        group: true,
      },
    });

    return NextResponse.json({ ok: true, calendar: duplicated }, { status: 201 });
  });
}
