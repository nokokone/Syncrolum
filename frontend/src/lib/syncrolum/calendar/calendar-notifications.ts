/**
 * Moteur de Notifications Automatiques pour les Rendez-vous Syncrolum
 * Canaux gérés : WhatsApp, SMS (via dispatchSmartMessage) & Email (via sendTransactionalEmail).
 *
 * Événements couverts :
 * 1. Confirmation immédiate lors de la prise de rendez-vous.
 * 2. Rappel H-24 (24 heures avant l'événement).
 * 3. Rappel H-1 (1 heure avant l'événement avec lien d'accès direct).
 * 4. Notification d'annulation ou reprogrammation.
 */

import { prisma } from '@/lib/server/prisma';
import { dispatchSmartMessage } from '@/lib/syncrolum/messaging/smart-router';
import { sendTransactionalEmail } from '@/lib/syncrolum/email/email-engine';

export type CalendarNotificationType =
  | 'CONFIRMATION'
  | 'REMINDER_H24'
  | 'REMINDER_H1'
  | 'CANCELLATION'
  | 'RESCHEDULED';

export async function sendAppointmentNotification(
  appointmentId: string,
  type: CalendarNotificationType,
): Promise<{ success: boolean; channelsNotified: string[] }> {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      calendar: true,
      contact: true,
    },
  });

  if (!appointment || !appointment.contact) {
    return { success: false, channelsNotified: [] };
  }

  const { contact, calendar } = appointment;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://syncrolum.com';

  const startFormatted = new Date(appointment.startAt).toLocaleString('fr-FR', {
    timeZone: appointment.timezone || 'Africa/Abidjan',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const meetingLink =
    appointment.locationUrl || appointment.meetingUrl || 'Lien fourni avant la réunion';

  const rescheduleUrl = appointment.rescheduleToken
    ? `${baseUrl}/book/reschedule/${appointment.rescheduleToken}`
    : `${baseUrl}/widget/bookings/${calendar?.slug || ''}`;

  let subject = '';
  let textBody = '';

  switch (type) {
    case 'CONFIRMATION':
      subject = `Confirmation : ${appointment.title} le ${startFormatted}`;
      textBody = `Bonjour ${contact.firstName},\n\nVotre rendez-vous "${appointment.title}" est bien confirmé pour le ${startFormatted} (${appointment.timezone || 'Africa/Abidjan'}).\n\nLieu / Visioconférence : ${meetingLink}\n\nEn cas d'imprévu, vous pouvez modifier votre créneau ici : ${rescheduleUrl}\n\nÀ très bientôt,\nL'équipe Syncrolum`;
      break;

    case 'REMINDER_H24':
      subject = `Rappel J-1 : Votre rendez-vous demain à ${startFormatted.split(' à ')[1] || ''}`;
      textBody = `Bonjour ${contact.firstName},\n\nCeci est un rappel : votre rendez-vous "${appointment.title}" aura lieu demain, le ${startFormatted}.\n\nLien de connexion : ${meetingLink}\n\nMerci de votre ponctualité !`;
      break;

    case 'REMINDER_H1':
      subject = `Rappel H-1 : Votre rendez-vous commence dans 1 heure`;
      textBody = `Bonjour ${contact.firstName},\n\nVotre entretien "${appointment.title}" commence dans 1 heure (${startFormatted.split(' à ')[1] || ''}).\n\nRejoindre directement la visioconférence : ${meetingLink}\n\nÀ tout de suite !`;
      break;

    case 'CANCELLATION':
      subject = `Annulation : ${appointment.title}`;
      textBody = `Bonjour ${contact.firstName},\n\nLe rendez-vous "${appointment.title}" prévu le ${startFormatted} a bien été annulé.\n\nVous pouvez planifier un nouveau créneau à tout moment : ${baseUrl}/widget/bookings/${calendar?.slug || ''}`;
      break;

    case 'RESCHEDULED':
      subject = `Mise à jour : ${appointment.title} déplacé au ${startFormatted}`;
      textBody = `Bonjour ${contact.firstName},\n\nVotre rendez-vous a bien été reprogrammé pour le ${startFormatted}.\n\nLien de connexion : ${meetingLink}`;
      break;
  }

  const channelsNotified: string[] = [];

  // 1. Envoi WhatsApp / SMS si numéro de téléphone disponible
  if (contact.phone) {
    try {
      const smartResult = await dispatchSmartMessage({
        organizationId: appointment.organizationId,
        contactId: contact.id,
        recipientPhone: contact.phone,
        requestedChannel: 'AUTO', // essaie WhatsApp en priorité, puis SMS
        body: textBody,
        skipBilling: true,
      });

      if (smartResult.ok) {
        channelsNotified.push(smartResult.resolvedChannel);
      }
    } catch (err) {
      console.warn('[Calendar Notifications] Erreur envoi WhatsApp/SMS:', err);
    }
  }

  // 2. Envoi Email si adresse email disponible
  if (contact.email) {
    try {
      const emailResult = await sendTransactionalEmail({
        organizationId: appointment.organizationId,
        to: contact.email,
        subject,
        text: textBody,
        html: `<div style="font-family:sans-serif; line-height:1.6; color:#1e293b;">
          <h2 style="color:#0284c7;">${subject}</h2>
          <p>${textBody.replace(/\n/g, '<br/>')}</p>
          <div style="margin-top:20px; padding:12px; background:#f0f9ff; border-radius:8px;">
            <strong>Lien de réunion :</strong> <a href="${meetingLink}">${meetingLink}</a>
          </div>
        </div>`,
      });

      if (emailResult.status === 'SENT') {
        channelsNotified.push('EMAIL');
      }
    } catch (err) {
      console.warn('[Calendar Notifications] Erreur envoi Email:', err);
    }
  }

  return { success: channelsNotified.length > 0, channelsNotified };
}
