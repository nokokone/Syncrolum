/**
 * Dispatcher de Notifications de Rendez-vous (Appointment Notifier V2.5)
 * Conforme aux spécifications GoHighLevel 2026 adaptées à Syncrolum.
 */

import { prisma } from '@/lib/server/prisma';
import { dispatchSmartMessage } from '@/lib/syncrolum/messaging/smart-router';
import { sendTransactionalEmail } from '@/lib/syncrolum/email/email-engine';

export type AppointmentNotificationEvent =
  | 'BOOKED_UNCONFIRMED'
  | 'BOOKED_CONFIRMED'
  | 'CANCELLED'
  | 'RESCHEDULED'
  | 'REMINDER'
  | 'FOLLOW_UP';

export interface AppointmentNotificationData {
  id: string;
  organizationId: string;
  calendarId?: string | null;
  contactId?: string | null;
  assignedUserId?: string | null;
  title: string;
  startAt: Date | string;
  endAt: Date | string;
  timezone?: string | null;
  locationUrl?: string | null;
  meetingUrl?: string | null;
  rescheduleToken?: string | null;
  cancelToken?: string | null;
  guestsJson?: unknown;
  calendar?: {
    name: string;
    slug: string;
    notificationsJson?: unknown;
  } | null;
  contact?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  assignedUser?: {
    id: string;
    name?: string | null;
    email?: string | null;
  } | null;
}

export interface NotificationDispatchResult {
  success: boolean;
  event: AppointmentNotificationEvent;
  channelsDispatched: string[];
  recipientsNotified: string[];
}

/**
 * Remplace les balises de modèle {{variable}} par les données réelles
 */
export function replaceNotificationPlaceholders(
  template: string,
  data: {
    contactName: string;
    appointmentStartTime: string;
    rescheduleLink: string;
    cancelLink: string;
    location: string;
    title: string;
  },
): string {
  return template
    .replace(/\{\{contact\.name\}\}/g, data.contactName)
    .replace(/\{\{appointment\.start_time\}\}/g, data.appointmentStartTime)
    .replace(/\{\{appointment\.title\}\}/g, data.title)
    .replace(/\{\{reschedule_link\}\}/g, data.rescheduleLink)
    .replace(/\{\{cancel_link\}\}/g, data.cancelLink)
    .replace(/\{\{location\}\}/g, data.location);
}

/**
 * Envoie les notifications pour un événement donné sur les canaux configurés
 */
export async function dispatchAppointmentNotification(
  event: AppointmentNotificationEvent,
  appointment: AppointmentNotificationData,
): Promise<NotificationDispatchResult> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://syncrolum.com';

  const tz = appointment.timezone || 'Africa/Abidjan';
  const startFormatted = new Date(appointment.startAt).toLocaleString('fr-FR', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const contactName = appointment.contact
    ? `${appointment.contact.firstName || ''} ${appointment.contact.lastName || ''}`.trim() ||
      'Client'
    : 'Client';

  const rescheduleLink = appointment.rescheduleToken
    ? `${baseUrl}/book/reschedule/${appointment.rescheduleToken}`
    : `${baseUrl}/book/id/${appointment.calendarId || ''}`;

  const cancelLink = appointment.cancelToken
    ? `${baseUrl}/book/cancel/${appointment.cancelToken}`
    : `${baseUrl}/book/id/${appointment.calendarId || ''}`;

  const location =
    appointment.locationUrl || appointment.meetingUrl || 'Lien fourni avant la réunion';

  // Modèles par défaut en français selon l'événement
  let subject = '';
  let defaultBody = '';

  switch (event) {
    case 'BOOKED_UNCONFIRMED':
      subject = `Demande de rendez-vous reçue : ${appointment.title}`;
      defaultBody = `Bonjour {{contact.name}},\n\nVotre demande de rendez-vous pour "{{appointment.title}}" le {{appointment.start_time}} a bien été reçue et est en attente de confirmation.\n\nLieu : {{location}}\n\nÀ très bientôt,\nL'équipe Syncrolum`;
      break;

    case 'BOOKED_CONFIRMED':
      subject = `Confirmation : ${appointment.title} le ${startFormatted}`;
      defaultBody = `Bonjour {{contact.name}},\n\nVotre rendez-vous pour "{{appointment.title}}" est confirmé pour le {{appointment.start_time}} (${tz}).\n\nLieu / Visioconférence : {{location}}\n\nModifier votre créneau : {{reschedule_link}}\nAnnuler : {{cancel_link}}\n\nÀ très bientôt,\nL'équipe Syncrolum`;
      break;

    case 'CANCELLED':
      subject = `Annulation de rendez-vous : ${appointment.title}`;
      defaultBody = `Bonjour {{contact.name}},\n\nVotre rendez-vous "{{appointment.title}}" prévu le {{appointment.start_time}} a été annulé.\n\nVous pouvez reprogrammer un créneau à tout moment ici : {{reschedule_link}}`;
      break;

    case 'RESCHEDULED':
      subject = `Rendez-vous déplacé : ${appointment.title}`;
      defaultBody = `Bonjour {{contact.name}},\n\nVotre rendez-vous "{{appointment.title}}" a bien été déplacé au {{appointment.start_time}} (${tz}).\n\nLieu : {{location}}\n\nModifier à nouveau : {{reschedule_link}}`;
      break;

    case 'REMINDER':
      subject = `Rappel : Votre rendez-vous "${appointment.title}" approche`;
      defaultBody = `Bonjour {{contact.name}},\n\nCeci est un rappel pour votre rendez-vous "{{appointment.title}}" prévu le {{appointment.start_time}} (${tz}).\n\nRejoindre directement : {{location}}`;
      break;

    case 'FOLLOW_UP':
      subject = `Suite à notre rendez-vous : ${appointment.title}`;
      defaultBody = `Bonjour {{contact.name}},\n\nMerci pour votre participation à notre entretien "{{appointment.title}}". N'hésitez pas à nous contacter si vous avez la moindre question.\n\nÀ très bientôt !`;
      break;
  }

  const messageText = replaceNotificationPlaceholders(defaultBody, {
    contactName,
    appointmentStartTime: startFormatted,
    rescheduleLink,
    cancelLink,
    location,
    title: appointment.title,
  });

  const channelsDispatched: string[] = [];
  const recipientsNotified: string[] = [];

  // Lecture de la configuration notificationsJson si présente
  const notifConfig = (appointment.calendar?.notificationsJson as {
    channels?: string[];
    additionalEmails?: string[];
    notifyStaff?: boolean;
    notifyContact?: boolean;
  }) || {
    channels: ['EMAIL', 'WHATSAPP'],
    notifyContact: true,
    notifyStaff: true,
  };

  const enabledChannels = notifConfig.channels || ['EMAIL', 'WHATSAPP'];

  // 1. Canal Email pour le contact
  if (appointment.contact?.email && enabledChannels.includes('EMAIL')) {
    try {
      await sendTransactionalEmail({
        organizationId: appointment.organizationId,
        to: appointment.contact.email,
        subject,
        text: messageText,
      });
      channelsDispatched.push('EMAIL');
      recipientsNotified.push(appointment.contact.email);
    } catch {
      /* ignore */
    }
  }

  // 2. Canal WhatsApp / SMS pour le contact
  if (
    appointment.contact?.phone &&
    (enabledChannels.includes('WHATSAPP') || enabledChannels.includes('SMS'))
  ) {
    try {
      const requestedChannel = enabledChannels.includes('WHATSAPP') ? 'AUTO' : 'SMS';
      await dispatchSmartMessage({
        organizationId: appointment.organizationId,
        contactId: appointment.contact.id,
        recipientPhone: appointment.contact.phone,
        requestedChannel,
        body: messageText,
        skipBilling: true,
      });
      channelsDispatched.push(requestedChannel === 'AUTO' ? 'WHATSAPP' : 'SMS');
      recipientsNotified.push(appointment.contact.phone);
    } catch {
      /* ignore */
    }
  }

  // 3. Email pour le staff assigné
  if (notifConfig.notifyStaff && appointment.assignedUser?.email) {
    try {
      await sendTransactionalEmail({
        organizationId: appointment.organizationId,
        to: appointment.assignedUser.email,
        subject: `[Équipe] ${subject}`,
        text: `Notification interne pour ${contactName} :\n\n${messageText}`,
      });
      recipientsNotified.push(appointment.assignedUser.email);
    } catch {
      /* ignore */
    }
  }

  // 4. In-App Notification interne
  try {
    if (appointment.assignedUserId) {
      await prisma.notification.create({
        data: {
          userId: appointment.assignedUserId,
          title: subject,
          body: messageText.slice(0, 500),
          type: 'CALENDAR_APPOINTMENT',
          dedupeKey: `appt_${appointment.id}_${event}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        },
      });
      channelsDispatched.push('IN_APP');
    }
  } catch {
    /* ignore if notification model differs */
  }

  return {
    success: true,
    event,
    channelsDispatched: Array.from(new Set(channelsDispatched)),
    recipientsNotified: Array.from(new Set(recipientsNotified)),
  };
}
