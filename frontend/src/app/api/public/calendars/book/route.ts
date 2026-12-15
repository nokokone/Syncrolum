export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { dispatchAppointmentNotification } from '@/lib/syncrolum/calendars/appointment-notifier';
import { generateGoogleMeetLink } from '@/lib/syncrolum/calendar/google-calendar';

const BookAppointmentSchema = z.object({
  calendarId: z.string().optional(),
  calendarSlug: z.string().optional(),
  orgSlug: z.string().optional(),
  startAt: z.string().datetime(),
  durationMinutes: z.number().int().min(5).max(480).default(30),
  timezone: z.string().default('Africa/Abidjan'),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().optional().nullable(),
  notes: z.string().max(3000).optional().nullable(),
  consentAccepted: z.boolean().default(true),
  guests: z.array(z.string().email()).optional().default([]),
  oneTimeToken: z.string().optional().nullable(),
  assignedUserId: z.string().optional().nullable(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const body = await req.json().catch(() => null);
  const parsed = BookAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const d = parsed.data;

  // 1. Résolution du calendrier
  let calendar = null;
  if (d.calendarId) {
    calendar = await prisma.calendar.findUnique({
      where: { id: d.calendarId },
      include: {
        staff: { include: { user: true } },
        organization: true,
      },
    });
  } else if (d.calendarSlug && d.orgSlug) {
    const org = await prisma.organization.findUnique({ where: { slug: d.orgSlug } });
    if (org) {
      calendar = await prisma.calendar.findUnique({
        where: {
          organizationId_slug: {
            organizationId: org.id,
            slug: d.calendarSlug,
          },
        },
        include: {
          staff: { include: { user: true } },
          organization: true,
        },
      });
    }
  }

  if (!calendar) {
    return NextResponse.json({ error: 'CALENDAR_NOT_FOUND' }, { status: 404 });
  }

  if (!calendar.isActive || calendar.status === 'INACTIVE') {
    return NextResponse.json({ error: 'CALENDAR_INACTIVE' }, { status: 400 });
  }

  const slotStart = new Date(d.startAt);
  const slotEnd = new Date(slotStart.getTime() + d.durationMinutes * 60 * 1000);

  // 2. Validation OneTimeLink si présent
  let validOneTimeLink: { id: string } | null = null;
  if (d.oneTimeToken) {
    const otl = await prisma.calendarOneTimeLink.findFirst({
      where: {
        calendarId: calendar.id,
        token: d.oneTimeToken,
      },
    });

    if (!otl || otl.usedAt !== null) {
      return NextResponse.json({ error: 'INVALID_OR_EXPIRED_ONE_TIME_LINK' }, { status: 400 });
    }
    validOneTimeLink = otl;
  }

  // 3. Attribution du membre staff
  let assignedStaffUserId = d.assignedUserId;
  if (!assignedStaffUserId && calendar.staff.length > 0) {
    assignedStaffUserId = calendar.staff[0]?.userId ?? null;
  }

  // 4. Atomicité & Vérification anti-double réservation dans une transaction Prisma
  const maxPerSlot = calendar.maxBookingsPerSlot || 1;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Vérifier les collisions actives sur ce créneau pour ce calendrier
      const collisions = await tx.appointment.count({
        where: {
          calendarId: calendar.id,
          status: { notIn: ['CANCELLED', 'NOSHOW'] },
          startAt: { lt: slotEnd },
          endAt: { gt: slotStart },
          ...(calendar.type.includes('ROUND_ROBIN') && assignedStaffUserId
            ? { assignedUserId: assignedStaffUserId }
            : {}),
        },
      });

      if (collisions >= maxPerSlot) {
        throw new Error('SLOT_NO_LONGER_AVAILABLE');
      }

      // Upsert du Contact dans le CRM
      let contact = await tx.contact.findFirst({
        where: {
          organizationId: calendar.organizationId,
          email: d.email,
        },
      });

      if (contact) {
        contact = await tx.contact.update({
          where: { id: contact.id },
          data: {
            firstName: d.firstName || contact.firstName,
            lastName: d.lastName || contact.lastName,
            phone: d.phone ?? contact.phone,
            ...(calendar.autoAssignContact && assignedStaffUserId
              ? { assignedUserId: assignedStaffUserId }
              : {}),
          },
        });
      } else {
        contact = await tx.contact.create({
          data: {
            organizationId: calendar.organizationId,
            firstName: d.firstName,
            lastName: d.lastName,
            email: d.email,
            phone: d.phone ?? null,
            assignedToUserId:
              calendar.autoAssignContact && assignedStaffUserId ? assignedStaffUserId : null,
          },
        });
      }

      // Calcul serveur du montant à payer si requis
      let orderId: string | null = null;
      let paymentAmount = 0;
      const paymentConfig =
        (calendar.paymentConfigJson as {
          paymentRequired?: boolean;
          totalPriceCents?: number;
          depositType?: string;
          depositValue?: number;
        }) || {};

      const isPaymentRequired = calendar.paymentRequired || paymentConfig.paymentRequired || false;

      if (isPaymentRequired) {
        const fullPrice = paymentConfig.totalPriceCents ?? calendar.totalPriceCents ?? 0;
        const depositType = paymentConfig.depositType ?? calendar.depositType;
        const depositValue = paymentConfig.depositValue ?? calendar.depositValue;

        if (depositType === 'PERCENTAGE' && depositValue) {
          paymentAmount = Math.round((fullPrice * depositValue) / 100);
        } else if (depositType === 'FIXED_AMOUNT' && depositValue) {
          paymentAmount = depositValue;
        } else {
          paymentAmount = fullPrice;
        }

        if (paymentAmount > 0) {
          const order = await tx.order.create({
            data: {
              organizationId: calendar.organizationId,
              contactId: contact.id,
              amount: paymentAmount,
              currency: calendar.currency || 'XOF',
              status: 'PENDING',
              provider: 'bictorys',
              customerEmail: d.email,
              customerName: `${d.firstName} ${d.lastName}`,
              customerPhone: d.phone ?? null,
              expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
              metadata: {
                calendarId: calendar.id,
                organizationId: calendar.organizationId,
                contactId: contact.id,
              },
            },
          });
          orderId = order.id;
        }
      }

      // Génération de tokens sécurisés base64url
      const rescheduleToken = crypto.randomBytes(24).toString('base64url');
      const cancelToken = crypto.randomBytes(24).toString('base64url');

      // Visioconférence Google Meet si configurée
      let locationUrl: string | null = null;
      const staffEntry = calendar.staff.find((s) => s.userId === assignedStaffUserId);
      if (staffEntry?.locationType === 'GOOGLE_MEET') {
        locationUrl = await generateGoogleMeetLink(
          calendar.organizationId,
          assignedStaffUserId ?? '',
          {
            title: `${calendar.name} — ${d.firstName} ${d.lastName}`,
            startAt: slotStart,
            endAt: slotEnd,
            attendeeEmail: d.email,
          },
        );
      } else if (staffEntry?.locationUrl) {
        locationUrl = staffEntry.locationUrl;
      }

      const initialStatus =
        isPaymentRequired && paymentAmount > 0
          ? 'UNCONFIRMED'
          : calendar.autoConfirm
            ? 'CONFIRMED'
            : 'UNCONFIRMED';

      const appointment = await tx.appointment.create({
        data: {
          organizationId: calendar.organizationId,
          calendarId: calendar.id,
          contactId: contact.id,
          assignedUserId: assignedStaffUserId ?? null,
          assignedToUserId: assignedStaffUserId ?? null,
          title: `${calendar.name} — ${d.firstName} ${d.lastName}`,
          startAt: slotStart,
          endAt: slotEnd,
          timezone: d.timezone,
          locationUrl,
          meetingUrl: locationUrl,
          guestsJson: d.guests,
          notes: d.notes ?? null,
          rescheduleToken,
          cancelToken,
          orderId,
          paymentStatus: isPaymentRequired && paymentAmount > 0 ? 'PENDING' : 'PAID',
          amountCents: paymentAmount,
          currency: calendar.currency || 'XOF',
          status: initialStatus,
        },
        include: {
          calendar: true,
          contact: true,
          // Jamais l'utilisateur complet (hash du mot de passe, PIN...).
          assignedUser: { select: { id: true, name: true, email: true } },
        },
      });

      // Invalidation immédiate du token one-time
      if (validOneTimeLink) {
        await tx.calendarOneTimeLink.update({
          where: { id: validOneTimeLink.id },
          data: { usedAt: new Date() },
        });
      }

      return { appointment, isPaymentRequired, paymentAmount, orderId };
    });

    // 5. Envoi immédiat des notifications si pas de paiement en attente
    if (!result.isPaymentRequired || result.paymentAmount === 0) {
      const eventType = calendar.autoConfirm ? 'BOOKED_CONFIRMED' : 'BOOKED_UNCONFIRMED';
      void dispatchAppointmentNotification(eventType, result.appointment).catch(() => {});
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://syncrolum.com';

    return NextResponse.json(
      {
        ok: true,
        appointmentId: result.appointment.id,
        status: result.appointment.status,
        confirmationType: calendar.confirmationType,
        confirmationMessage:
          calendar.confirmationMessage || 'Votre rendez-vous a bien été enregistré avec succès.',
        redirectUrl: calendar.redirectUrl || null,
        rescheduleUrl: `${baseUrl}/book/reschedule/${result.appointment.rescheduleToken}`,
        cancelUrl: `${baseUrl}/book/cancel/${result.appointment.cancelToken}`,
        paymentRequired: result.isPaymentRequired && result.paymentAmount > 0,
        paymentAmount: result.paymentAmount,
        currency: calendar.currency || 'XOF',
        paymentUrl:
          result.isPaymentRequired && result.paymentAmount > 0 && result.orderId
            ? `${baseUrl}/checkout/pay/${result.orderId}`
            : null,
      },
      { status: 201 },
    );
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'SLOT_NO_LONGER_AVAILABLE') {
      return NextResponse.json(
        { error: 'SLOT_NO_LONGER_AVAILABLE', message: 'Ce créneau vient d’être réservé.' },
        { status: 409 },
      );
    }
    throw err;
  }
}
