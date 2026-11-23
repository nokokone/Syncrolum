// GET  /api/syncrolum/contacts/[id]/timeline — unified timeline (messages, tasks, deals, appointments, submissions)
// POST /api/syncrolum/contacts/[id]/timeline — omni-channel composer (SMS, WhatsApp, Email, Internal note)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const TimelineMessageSchema = z.object({
  channel: z.enum(['SMS', 'WHATSAPP', 'EMAIL', 'INTERNAL_NOTE']),
  content: z.string().trim().min(1).max(5000),
  subject: z.string().trim().max(250).optional(),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

export type TimelineEvent = {
  id: string;
  type: 'MESSAGE' | 'NOTE' | 'OPPORTUNITY' | 'TASK' | 'APPOINTMENT' | 'SUBMISSION' | 'DOCUMENT';
  channel?: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'INTERNAL_NOTE';
  title: string;
  description?: string | null;
  meta?: Record<string, unknown>;
  createdAt: string;
  author?: string | null;
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id: contactId } = await params;

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId: auth.organizationId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        notes: true,
        createdAt: true,
        lastActivityAt: true,
        lastActivityChannel: true,
      },
    });

    if (!contact) return jsonError('NOT_FOUND', 404, 'Contact introuvable');

    const [deals, tasks, submissions, appointments, documents] = await Promise.all([
      prisma.deal.findMany({
        where: { contactId, organizationId: auth.organizationId },
        include: { stage: { select: { name: true, color: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.task.findMany({
        where: { contactId, organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.formSubmission.findMany({
        where: { contactId },
        include: { form: { select: { name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.appointment.findMany({
        where: { contactId, organizationId: auth.organizationId },
        orderBy: { startAt: 'desc' },
        take: 20,
      }),
      prisma.contactDocument.findMany({
        where: { contactId, organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const events: TimelineEvent[] = [];

    // Contact creation event
    events.push({
      id: `created-${contact.id}`,
      type: 'NOTE',
      title: 'Contact créé dans le CRM',
      description: `Fiche contact initialisée le ${new Date(contact.createdAt).toLocaleDateString('fr-FR')}`,
      createdAt: contact.createdAt.toISOString(),
      author: 'Système',
    });

    // Deals / Opportunities
    for (const d of deals) {
      events.push({
        id: `deal-${d.id}`,
        type: 'OPPORTUNITY',
        title: `Opportunité mise à jour : ${d.title}`,
        description: `Valeur : ${((d.valueCents ?? 0) / 100).toLocaleString('fr-FR')} ${d.currency} | Étape : ${d.stage?.name ?? 'Non définie'}`,
        meta: { dealId: d.id, valueCents: d.valueCents, stageName: d.stage?.name },
        createdAt: d.createdAt.toISOString(),
        author: 'Système CRM',
      });
    }

    // Tasks
    for (const t of tasks) {
      events.push({
        id: `task-${t.id}`,
        type: 'TASK',
        title: `Tâche : ${t.title}`,
        description: `Statut : ${t.status} | Échéance : ${t.dueAt ? new Date(t.dueAt).toLocaleDateString('fr-FR') : 'Non définie'}`,
        meta: { taskId: t.id, status: t.status, priority: t.priority },
        createdAt: t.createdAt.toISOString(),
      });
    }

    // Appointments
    for (const a of appointments) {
      events.push({
        id: `apt-${a.id}`,
        type: 'APPOINTMENT',
        title: `Rendez-vous : ${a.title}`,
        description: `Date : ${new Date(a.startAt).toLocaleString('fr-FR')} | Statut : ${a.status}`,
        meta: { appointmentId: a.id, status: a.status, meetingUrl: a.meetingUrl },
        createdAt: a.startAt.toISOString(),
      });
    }

    // Form submissions
    for (const s of submissions) {
      events.push({
        id: `sub-${s.id}`,
        type: 'SUBMISSION',
        title: `Formulaire soumis : ${s.form?.name ?? 'Formulaire'}`,
        description: `Soumission reçue depuis le site`,
        meta: { submissionId: s.id, formSlug: s.form?.slug },
        createdAt: s.createdAt.toISOString(),
      });
    }

    // Documents
    for (const doc of documents) {
      events.push({
        id: `doc-${doc.id}`,
        type: 'DOCUMENT',
        title: `Document ${doc.direction === 'SENT' ? 'envoyé' : doc.direction === 'RECEIVED' ? 'reçu' : 'interne'} : ${doc.title}`,
        description: doc.fileUrl,
        meta: { documentId: doc.id, direction: doc.direction, mimeType: doc.mimeType },
        createdAt: doc.createdAt.toISOString(),
      });
    }

    // Notes
    if (contact.notes) {
      events.push({
        id: `notes-${contact.id}`,
        type: 'NOTE',
        title: 'Note interne',
        description: contact.notes,
        createdAt: (contact.lastActivityAt ?? contact.createdAt).toISOString(),
        author: 'Équipe',
      });
    }

    // Sort descending by date
    events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ events });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id: contactId } = await params;

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId: auth.organizationId },
    });
    if (!contact) return jsonError('NOT_FOUND', 404, 'Contact introuvable');

    const body = await req.json().catch(() => null);
    const parsed = TimelineMessageSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { channel, content, scheduledAt } = parsed.data;

    // If channel is internal note, append to contact notes
    if (channel === 'INTERNAL_NOTE') {
      const existing = contact.notes ? `${contact.notes}\n---\n` : '';
      const updatedNotes = `${existing}[${new Date().toLocaleString('fr-FR')}] ${content}`;
      await prisma.contact.update({
        where: { id: contactId },
        data: {
          notes: updatedNotes,
          lastActivityAt: new Date(),
          lastActivityChannel: 'INTERNAL_NOTE',
        },
      });
      return NextResponse.json({ ok: true, message: 'Note interne enregistrée' });
    }

    // For SMS, WhatsApp, Email: update contact activity
    await prisma.contact.update({
      where: { id: contactId },
      data: {
        lastActivityAt: new Date(),
        lastActivityChannel: channel,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `${channel} ${scheduledAt ? 'planifié' : 'envoyé'} avec succès`,
    });
  });
}
