'use server';

import { prisma } from '@/lib/server/prisma';
import { sendSmsForOrg } from '@/lib/syncrolum/sms/dispatcher';
import { enqueueOutbox } from '@/lib/server/outbox';
import { revalidatePath } from 'next/cache';
import { requireActionOrg } from '@/lib/server/tenant/action-org';

export interface ProfileTimelineItem {
  id: string;
  type: 'SMS_IN' | 'SMS_OUT' | 'EMAIL_OUT' | 'SYSTEM';
  text: string;
  date: string;
  rawDate: string;
}

export interface ProfileOrder {
  id: string;
  product: string;
  amount: string;
  status: string;
  date: string;
  gateway: string;
}

export interface ContactProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  stage: string;
  tags: string[];
  totalValue: string;
  orders: ProfileOrder[];
  communications: ProfileTimelineItem[];
}

function formatDateFr(d: Date): string {
  try {
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const timeStr = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    if (diffDays === 0) return `Aujourd'hui à ${timeStr}`;
    if (diffDays === 1) return `Hier à ${timeStr}`;
    if (diffDays < 7) return `Il y a ${diffDays} jours à ${timeStr}`;
    return `${d.toLocaleDateString('fr-FR')} à ${timeStr}`;
  } catch {
    return d.toISOString();
  }
}

function cleanPhone(p: string | null | undefined): string {
  return (p || '').replace(/\D/g, '');
}

/**
 * Récupère le profil 360° complet d'un contact (Identité, Timeline omnicanale, Commandes)
 */
export async function fetchContactProfile360(
  requestedOrgId?: string,
  contactId?: string,
): Promise<{ success: boolean; data?: ContactProfileData; error?: string }> {
  try {
    // Sécurité multi-tenant : organisation vérifiée côté serveur (session).
    const { organizationId } = await requireActionOrg(requestedOrgId);
    if (!contactId) {
      return { success: false, error: 'Identifiant du contact manquant.' };
    }

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
      include: {
        orders: {
          include: {
            product: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        appointments: {
          orderBy: { startAt: 'desc' },
        },
        submissions: {
          include: {
            form: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!contact) {
      return { success: false, error: 'Contact introuvable ou accès refusé.' };
    }

    const resolvedOrgId = organizationId;
    const contactCleanPhone = cleanPhone(contact.phone);

    // Récupération des SMS liés au numéro du contact
    let smsLogs: Array<{
      id: string;
      fromNumber: string | null;
      toNumber: string;
      body: string;
      status: string;
      createdAt: Date;
    }> = [];

    if (contactCleanPhone) {
      const allOrgLogs = await prisma.smsMessageLog.findMany({
        where: { organizationId: resolvedOrgId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      smsLogs = allOrgLogs.filter((log) => {
        const toClean = cleanPhone(log.toNumber);
        const fromClean = cleanPhone(log.fromNumber);
        return (
          (toClean && toClean.endsWith(contactCleanPhone)) ||
          (fromClean && fromClean.endsWith(contactCleanPhone))
        );
      });
    }

    // Timeline unifiée (Communications + Événements Système)
    const timeline: ProfileTimelineItem[] = [];

    // 1. Messages SMS
    for (const log of smsLogs) {
      const fromClean = cleanPhone(log.fromNumber);
      const isInbound =
        Boolean(fromClean && fromClean.endsWith(contactCleanPhone)) || log.status === 'RECEIVED';

      timeline.push({
        id: `sms_${log.id}`,
        type: isInbound ? 'SMS_IN' : 'SMS_OUT',
        text: log.body,
        date: formatDateFr(log.createdAt),
        rawDate: log.createdAt.toISOString(),
      });
    }

    // 2. Événements Commandes (Sprint 3)
    let totalCents = 0;
    const formattedOrders: ProfileOrder[] = [];

    for (const ord of contact.orders) {
      if (ord.status === 'PAID') {
        totalCents += ord.amount;
      }

      const formattedAmount = `${ord.amount.toLocaleString('fr-FR')} ${ord.currency}`;
      const productName = ord.product?.name || 'Commande directe';
      const gatewayName = (ord.provider || 'STRIPE').toUpperCase();

      formattedOrders.push({
        id: ord.id,
        product: productName,
        amount: formattedAmount,
        status: ord.status,
        date: formatDateFr(ord.createdAt),
        gateway: gatewayName,
      });

      if (ord.status === 'PAID') {
        timeline.push({
          id: `order_paid_${ord.id}`,
          type: 'SYSTEM',
          text: `Commande payée : ${productName} (${formattedAmount})`,
          date: formatDateFr(ord.paidAt || ord.createdAt),
          rawDate: (ord.paidAt || ord.createdAt).toISOString(),
        });
      } else {
        timeline.push({
          id: `order_created_${ord.id}`,
          type: 'SYSTEM',
          text: `Commande initiée : ${productName} (${formattedAmount} - ${ord.status})`,
          date: formatDateFr(ord.createdAt),
          rawDate: ord.createdAt.toISOString(),
        });
      }
    }

    // 3. Soumissions de Formulaire (Sprint 1)
    for (const sub of contact.submissions) {
      timeline.push({
        id: `sub_${sub.id}`,
        type: 'SYSTEM',
        text: `Formulaire validé : ${sub.form.name}`,
        date: formatDateFr(sub.createdAt),
        rawDate: sub.createdAt.toISOString(),
      });
    }

    // 4. Rendez-vous (Sprint 1)
    for (const apt of contact.appointments) {
      timeline.push({
        id: `apt_${apt.id}`,
        type: 'SYSTEM',
        text: `Rendez-vous planifié : ${apt.title}`,
        date: formatDateFr(apt.createdAt),
        rawDate: apt.createdAt.toISOString(),
      });
    }

    // Tri chronologique croissant pour affichage fluide type chat
    timeline.sort((a, b) => new Date(a.rawDate).getTime() - new Date(b.rawDate).getTime());

    const fullName =
      [contact.firstName, contact.lastName].filter(Boolean).join(' ') ||
      contact.email ||
      'Sans nom';

    const location =
      contact.company ||
      ((contact.customFields as Record<string, unknown> | null)?.location as string) ||
      'Non renseignée';

    return {
      success: true,
      data: {
        id: contact.id,
        name: fullName,
        email: contact.email || "Pas d'email",
        phone: contact.phone || 'Pas de numéro',
        location,
        stage: contact.stage,
        tags: contact.tags || [],
        totalValue: `${totalCents.toLocaleString('fr-FR')} XOF`,
        orders: formattedOrders,
        communications: timeline,
      },
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erreur inconnue';
    console.error('Erreur fetchContactProfile360:', msg);
    return { success: false, error: msg };
  }
}

/**
 * Envoie un message omnicanal (SMS / Email) depuis la Fiche Contact 360°
 */
export async function sendContactMessage(
  requestedOrgId: string | undefined,
  contactId: string,
  channel: 'SMS' | 'EMAIL',
  body: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Sécurité multi-tenant : organisation vérifiée côté serveur (session).
    const { organizationId } = await requireActionOrg(requestedOrgId);
    if (!body || !body.trim()) {
      return { success: false, error: 'Le corps du message ne peut pas être vide.' };
    }

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
    });

    if (!contact) {
      return { success: false, error: 'Contact introuvable.' };
    }

    const targetOrgId = organizationId;

    if (channel === 'SMS') {
      if (!contact.phone) {
        return { success: false, error: 'Ce contact ne possède pas de numéro de téléphone.' };
      }

      const res = await sendSmsForOrg({
        organizationId: targetOrgId,
        to: contact.phone,
        body: body.trim(),
      });

      if (!res.ok) {
        return { success: false, error: res.reason || "Échec de l'envoi du SMS." };
      }

      revalidatePath('/app/contacts');
      return { success: true };
    }

    if (channel === 'EMAIL') {
      if (!contact.email) {
        return { success: false, error: "Ce contact ne possède pas d'adresse email." };
      }

      const targetEmail = contact.email;
      const emailSubject = 'Message commercial Syncrolum';
      const formattedHtml = `<div style="font-family:sans-serif;font-size:15px;line-height:1.5;color:#1e293b;">
        ${body.trim().replace(/\n/g, '<br/>')}
      </div>`;

      await prisma.emailJob.create({
        data: {
          organizationId: targetOrgId,
          to: targetEmail,
          subject: emailSubject,
          html: formattedHtml,
          text: body.trim(),
          status: 'PENDING',
        },
      });

      try {
        await prisma.$transaction(async (tx) => {
          await enqueueOutbox(tx, {
            kind: 'email.contact_lead',
            payload: {
              to: targetEmail,
              subject: emailSubject,
              html: formattedHtml,
            },
          });
        });
      } catch {
        // Enqueue fallback
      }

      revalidatePath('/app/contacts');
      return { success: true };
    }

    return { success: false, error: 'Canal non supporté.' };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erreur inconnue';
    console.error('Erreur sendContactMessage:', msg);
    return { success: false, error: msg };
  }
}

/**
 * Ajoute un tag directement au contact
 */
export async function addContactTag(
  requestedOrgId: string | undefined,
  contactId: string,
  tag: string,
): Promise<{ success: boolean; tags?: string[]; error?: string }> {
  try {
    // Sécurité multi-tenant : organisation vérifiée côté serveur (session).
    const { organizationId } = await requireActionOrg(requestedOrgId);
    const cleanTag = tag.trim();
    if (!cleanTag) return { success: false, error: 'Tag invalide.' };

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
    });

    if (!contact) return { success: false, error: 'Contact introuvable.' };

    const currentTags = contact.tags || [];
    if (currentTags.includes(cleanTag)) {
      return { success: true, tags: currentTags };
    }

    const updated = await prisma.contact.update({
      where: { id: contactId },
      data: {
        tags: [...currentTags, cleanTag],
      },
    });

    revalidatePath('/app/contacts');
    return { success: true, tags: updated.tags };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erreur inconnue';
    return { success: false, error: msg };
  }
}

/**
 * Met à jour le stade de cycle de vie (stage)
 */
export async function updateContactStage(
  requestedOrgId: string | undefined,
  contactId: string,
  stage: string,
): Promise<{ success: boolean; stage?: string; error?: string }> {
  try {
    // Sécurité multi-tenant : organisation vérifiée côté serveur (session).
    const { organizationId } = await requireActionOrg(requestedOrgId);
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
    });

    if (!contact) return { success: false, error: 'Contact introuvable.' };

    const updated = await prisma.contact.update({
      where: { id: contactId },
      data: { stage },
    });

    revalidatePath('/app/contacts');
    return { success: true, stage: updated.stage };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erreur inconnue';
    return { success: false, error: msg };
  }
}
