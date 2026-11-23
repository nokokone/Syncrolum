export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { AUTOMATION_RECIPES } from '@/lib/syncrolum/automations/recipes';

const createWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(150),
  folderId: z.string().optional().nullable(),
  recipeKey: z.string().optional().nullable(),
  triggerType: z.string().optional().nullable(),
  actionType: z.string().optional().nullable(),
  graphJson: z.record(z.string(), z.any()).optional(),
  settingsJson: z.record(z.string(), z.any()).optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');
  const status = searchParams.get('status');
  const search = searchParams.get('search');

  const whereClause: Prisma.AutomationWorkflowWhereInput = {
    organizationId: gate.organizationId,
  };

  if (folderId && folderId !== 'ALL') {
    whereClause.folderId = folderId === 'NONE' ? null : folderId;
  }

  if (status && status !== 'ALL') {
    whereClause.status = status;
  } else {
    // Par défaut, ne pas afficher les workflows supprimés (soft-delete)
    whereClause.status = { not: 'DELETED' };
  }

  if (search && search.trim()) {
    whereClause.name = { contains: search.trim(), mode: 'insensitive' };
  }

  const workflows = await prisma.automationWorkflow.findMany({
    where: whereClause,
    include: {
      folder: { select: { id: true, name: true } },
      _count: { select: { enrollments: true, logs: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ ok: true, workflows });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = createWorkflowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { name, folderId, recipeKey, triggerType, actionType } = parsed.data;

  let graph = parsed.data.graphJson;

  // 1. Initialisation depuis une recette
  if (recipeKey) {
    const foundRecipe = AUTOMATION_RECIPES.find((r) => r.key === recipeKey);
    if (foundRecipe) {
      graph = foundRecipe.graph;
    }
  }

  // 2. Initialisation depuis la création rapide "Si ceci se produit → Faire cela"
  if (!graph && triggerType && actionType) {
    graph = {
      triggers: [
        {
          id: 'trig_quick',
          type: triggerType,
          label: getTriggerLabel(triggerType),
          config: {},
        },
      ],
      nodes: [
        {
          id: 'step_quick_action',
          type: actionType,
          label: getActionLabel(actionType),
          config: {},
        },
        {
          id: 'step_quick_end',
          type: 'END',
          label: 'Fin du parcours',
          config: {},
        },
      ],
      edges: [
        { id: 'eq1', source: 'trig_quick', target: 'step_quick_action' },
        { id: 'eq2', source: 'step_quick_action', target: 'step_quick_end' },
      ],
    };
  }

  // 3. Fallback graphe vierge
  if (!graph) {
    graph = {
      triggers: [
        {
          id: 'trig_init',
          type: 'CONTACT_CREATED',
          label: 'Contact Créé',
          config: {},
        },
      ],
      nodes: [
        {
          id: 'step_init_end',
          type: 'END',
          label: 'Fin du Workflow',
          config: {},
        },
      ],
      edges: [{ id: 'e_init', source: 'trig_init', target: 'step_init_end' }],
    };
  }

  const created = await prisma.automationWorkflow.create({
    data: {
      organizationId: gate.organizationId,
      name,
      folderId: folderId ?? null,
      recipeKey: recipeKey ?? null,
      graphJson: graph as unknown as Prisma.InputJsonValue,
      settingsJson: parsed.data.settingsJson ?? {
        allowReEntry: false,
        stopOnResponse: false,
        timezone: 'Africa/Abidjan',
        senderName: '',
        senderEmail: '',
      },
      status: 'DRAFT',
    },
    include: {
      folder: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ ok: true, workflow: created }, { status: 201 });
}

function getTriggerLabel(type: string): string {
  switch (type) {
    case 'CONTACT_CREATED':
      return 'Nouveau Contact Créé';
    case 'CONTACT_UPDATED':
      return 'Contact Modifié';
    case 'TAG_ADDED':
      return 'Tag Ajouté au Contact';
    case 'TAG_REMOVED':
      return 'Tag Retiré du Contact';
    case 'APPOINTMENT_BOOKED':
      return 'Rendez-vous Réservé';
    case 'FORM_SUBMITTED':
      return 'Formulaire Soumis';
    case 'ORDER_PAID':
      return 'Commande Payée (Pack MLM)';
    case 'MESSAGE_RECEIVED':
      return 'Message Entrant (WhatsApp / Chat)';
    default:
      return type;
  }
}

function getActionLabel(type: string): string {
  switch (type) {
    case 'SEND_EMAIL':
      return 'Envoyer un Email';
    case 'SEND_SMS_WHATSAPP':
      return 'Envoyer un SMS / WhatsApp';
    case 'ADD_TAG':
      return 'Ajouter un Tag CRM';
    case 'REMOVE_TAG':
      return 'Retirer un Tag CRM';
    case 'UPDATE_CONTACT':
      return 'Mettre à jour le Contact';
    case 'ASSIGN_USER':
      return 'Assigner à un Distributeur';
    case 'TOGGLE_DND':
      return 'Activer / Désactiver NPD';
    case 'CREATE_TASK':
      return 'Créer une Tâche CRM';
    case 'CALL_AI_AGENT':
      return 'Appeler un Agent IA';
    case 'WAIT':
      return 'Attendre un Délai ou Événement';
    case 'CONDITION':
      return 'Condition Si / Sinon';
    case 'GO_TO':
      return 'Aller à une Étape';
    default:
      return type;
  }
}
