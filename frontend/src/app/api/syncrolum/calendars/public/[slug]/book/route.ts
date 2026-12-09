export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { getProvider, breaker } from '@/lib/server/payments/provider-singleton';
import { sendAppointmentNotification } from '@/lib/syncrolum/calendar/calendar-notifications';
import { generateGoogleMeetLink } from '@/lib/syncrolum/calendar/google-calendar';
import { createLogger } from '@/lib/server/logger';
const log = createLogger();

const BookAppointmentSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string(),
  endTime: z.string(),
  durationMinutes: z.number().int().min(5),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  assignedStaffUserId: z.string().optional().nullable(),
  guests: z.array(z.string().email()).default([]),
  timezone: z.string().default('Africa/Abidjan'),
  consentGiven: z.boolean().default(true),
  oneTimeToken: z.string().optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { slug } = await context.params;
    const calendar = await prisma.calendar.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
        isActive: true,
      },
      include: {
        organization: true,
        staff: true,
      },
    });

    if (!calendar) {
      return NextResponse.json({ error: 'CALENDAR_NOT_FOUND' }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = BookAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    let startAt: Date;
    let endAt: Date;

    if (d.startTime.includes('T')) {
      startAt = new Date(d.startTime);
      endAt = new Date(d.endTime);
    } else {
      startAt = new Date(`${d.date}T${d.startTime}:00.000Z`);
      endAt = new Date(`${d.date}T${d.endTime}:00.000Z`);
    }

    if (endAt <= startAt) {
      return NextResponse.json({ error: 'INVALID_SLOT' }, { status: 400 });
    }

    // Vérifier si le One-Time Token a déjà été utilisé
    if (d.oneTimeToken) {
      const link = await prisma.calendarOneTimeLink.findFirst({
        where: { token: d.oneTimeToken, calendarId: calendar.id },
      });
      if (link?.usedAt) {
        return NextResponse.json(
          {
            error: 'LINK_EXPIRED',
            message: 'Ce lien de réservation à usage unique a déjà été utilisé.',
          },
          { status: 410 },
        );
      }
    }

    // 1. Trouver ou créer le Contact
    let contact = await prisma.contact.findFirst({
      where: {
        organizationId: calendar.organizationId,
        email: d.email,
      },
    });

    if (!contact) {
      contact = await prisma.contact.create({
        data: {
          organizationId: calendar.organizationId,
          firstName: d.firstName,
          lastName: d.lastName,
          email: d.email,
          phone: d.phone ?? null,
          source: `Calendar: ${calendar.name}`,
        },
      });
    } else if (d.phone && !contact.phone) {
      await prisma.contact.update({
        where: { id: contact.id },
        data: { phone: d.phone },
      });
    }

    // 2. Déterminer l'hôte attribué
    let assignedUserId = d.assignedStaffUserId;
    if (!assignedUserId && calendar.staff.length > 0) {
      assignedUserId = calendar.staff[0]?.userId;
    }

    const titleTemplate = calendar.invitationTitle || '{{contact.name}} — Entretien Syncrolum';
    const title = titleTemplate
      .replace('{{contact.name}}', `${d.firstName} ${d.lastName}`)
      .replace('{{calendar.name}}', calendar.name);

    // 3. Statut initial (si paiement requis, PENDING)
    const requiresPayment = calendar.paymentRequired && calendar.totalPriceCents > 0;
    const initialStatus = requiresPayment
      ? 'PENDING'
      : calendar.autoConfirm
        ? 'CONFIRMED'
        : 'SCHEDULED';

    // 4. Générer le lien de visioconférence Google Meet si applicable
    let finalMeetingUrl = calendar.staff[0]?.locationUrl ?? null;
    if (assignedUserId && (!finalMeetingUrl || calendar.staff[0]?.locationType === 'GOOGLE_MEET')) {
      finalMeetingUrl = await generateGoogleMeetLink(calendar.organizationId, assignedUserId, {
        title,
        startAt,
        endAt,
        attendeeEmail: d.email,
      });
    }

    // 5. Créer le rendez-vous
    const appointment = await prisma.appointment.create({
      data: {
        organizationId: calendar.organizationId,
        calendarId: calendar.id,
        contactId: contact.id,
        assignedToUserId: assignedUserId ?? null,
        assignedUserId: assignedUserId ?? null,
        title,
        description: d.notes ?? null,
        notes: d.notes ?? null,
        startAt,
        endAt,
        status: initialStatus,
        paymentStatus: requiresPayment ? 'PENDING' : 'FREE',
        amountCents: calendar.totalPriceCents,
        currency: calendar.currency,
        timezone: d.timezone || 'Africa/Abidjan',
        guests: d.guests,
        guestsJson: d.guests || [],
        oneTimeToken: d.oneTimeToken ?? null,
        location: calendar.staff[0]?.locationType ?? 'GOOGLE_MEET',
        meetingUrl: finalMeetingUrl,
        locationUrl: finalMeetingUrl,
      },
    });

    // 6. Invalider le One-Time Link si utilisé
    if (d.oneTimeToken) {
      await prisma.calendarOneTimeLink.updateMany({
        where: { token: d.oneTimeToken, calendarId: calendar.id },
        data: { usedAt: new Date() },
      });
    }

    // Déclencher la notification de confirmation si aucun paiement préalable n'est requis
    if (!requiresPayment) {
      void sendAppointmentNotification(appointment.id, 'CONFIRMATION');
    }

    // 6. Générer lien de paiement si applicable (Bictorys XOF)
    let paymentUrl: string | null = null;
    if (requiresPayment) {
      try {
        const depositAmount =
          calendar.depositType === 'PERCENTAGE' && calendar.depositValue
            ? Math.round((calendar.totalPriceCents * calendar.depositValue) / 100)
            : calendar.depositType === 'FIXED_AMOUNT' && calendar.depositValue
              ? calendar.depositValue
              : calendar.totalPriceCents;

        const publicUrl =
          process.env.NEXT_PUBLIC_APP_URL || process.env.PUBLIC_URL || 'http://localhost:3000';
        const provider = getProvider();
        const chargeCustomer: { name: string; email: string; phone?: string } = {
          name: `${d.firstName} ${d.lastName}`,
          email: d.email,
          ...(d.phone ? { phone: d.phone } : {}),
        };

        const chargeResult = await breaker.execute(() =>
          provider.charge({
            amount: depositAmount,
            currency: 'XOF',
            customer: chargeCustomer,
            successUrl: `${publicUrl}/widget/bookings/${slug}?status=success&appointmentId=${appointment.id}`,
            failureUrl: `${publicUrl}/widget/bookings/${slug}?status=failed&appointmentId=${appointment.id}`,
            externalRef: appointment.id,
            metadata: {
              title: `Rendez-vous: ${calendar.name}`,
              appointmentId: appointment.id,
              calendarId: calendar.id,
            },
          }),
        );

        if (chargeResult?.paymentUrl) {
          paymentUrl = chargeResult.paymentUrl;
        }
      } catch (err) {
        log.warn('[Calendar Public Book] Erreur initiation paiement Bictorys:', { err: err });
      }
    }

    return NextResponse.json(
      {
        ok: true,
        appointmentId: appointment.id,
        status: appointment.status,
        paymentRequired: requiresPayment,
        paymentUrl,
        confirmationType: calendar.confirmationType,
        confirmationMessage:
          calendar.confirmationMessage || 'Votre rendez-vous a bien été confirmé.',
        redirectUrl: calendar.redirectUrl,
      },
      { status: 201 },
    );
  });
}
