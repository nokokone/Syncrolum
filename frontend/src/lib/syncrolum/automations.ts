import 'server-only';
import { prisma } from '@/lib/server/prisma';
import { enqueueOutbox } from '@/lib/server/outbox';
import { sendSmsForOrg } from '@/lib/syncrolum/sms/dispatcher';
import { executeWorkflowDAG, type WorkflowGraph, type WorkflowExecutionContext } from './workflows';

/**
 * Replace {{var}} placeholders in a template with values from `vars`.
 * Used by SEND_SMS (and SEND_EMAIL in the future) to personalize messages
 * with contact fields.
 */
function interpolate(template: string, vars: Record<string, string | null | undefined>): string {
  return template.replace(/{{\s*(\w+)\s*}}/g, (_m, key: string) => vars[key] ?? '');
}

/**
 * Syncrolum automations engine.
 *
 * Call `fireAutomations(organizationId, trigger, context)` from any
 * mutating route after the DB write. The engine looks up all enabled
 * Automation rows matching the trigger + organization, evaluates optional
 * `triggerConfig` matchers, executes the action, and persists an
 * AutomationRun for the history view.
 *
 * Actions are intentionally conservative in this MVP:
 *   SEND_EMAIL         → enqueues an EmailJob row (bypassing outbox contract)
 *   CREATE_TASK        → creates a Task row linked to the contact when known
 *   ADD_TAG            → appends to contact.tags
 *   SET_CONTACT_STAGE  → updates contact.stage
 *   ADD_NOTE           → appends to contact.notes (prepended with timestamp)
 *
 * All actions are best-effort: a failing action records SKIPPED/FAILED on
 * AutomationRun but never throws back to the caller.
 */

export type AutomationTrigger =
  | 'CONTACT_CREATED'
  | 'DEAL_WON'
  | 'DEAL_STAGE_CHANGED'
  | 'FORM_SUBMITTED'
  | 'TASK_OVERDUE'
  | 'APPOINTMENT_BOOKED'
  | 'LINK_CLICKED'
  | 'INBOUND_SMS'
  | 'ORDER_COMPLETED';

export type AutomationContext = {
  contactId?: string | undefined;
  dealId?: string | undefined;
  taskId?: string | undefined;
  formId?: string | undefined;
  submissionId?: string | undefined;
  stageId?: string | undefined;
  stageName?: string | undefined;
  appointmentId?: string | undefined;
  triggerLinkId?: string | undefined;
  triggerLinkSlug?: string | undefined;
  orderId?: string | undefined;
  productId?: string | undefined;
  amountCents?: number | undefined;
  currency?: string | undefined;
};

type ActionConfig = Record<string, unknown>;
type TriggerConfig = Record<string, unknown>;

/**
 * Durable fire-and-forget:
 *   1. Find all enabled rules matching the trigger + triggerConfig matcher.
 *   2. Insert ONE AutomationRun(status=PENDING) per rule, atomically.
 *      These rows survive a process crash — the drain cron picks them up.
 *   3. Immediately attempt inline execution (best effort, kept synchronous
 *      for low-latency UX). If inline fails or the process dies, the cron
 *      drainer in app/api/cron/automations-drain/route.ts retries with
 *      exponential backoff up to maxAttempts, then marks DEAD.
 *
 * Callers may `void fireAutomations(...)` (fire-and-forget) OR `await` it
 * if they want to be sure PENDING rows are persisted before responding.
 * `await`-ing does NOT block on the inline execution — it only blocks on
 * the durability write.
 */
export function fireAutomations(
  organizationId: string,
  trigger: AutomationTrigger,
  context: AutomationContext,
): Promise<void> {
  return enqueueAndExecute(organizationId, trigger, context);
}

async function enqueueAndExecute(
  organizationId: string,
  trigger: AutomationTrigger,
  context: AutomationContext,
): Promise<void> {
  // 1. Find all matching rules and persist PENDING rows (durability).
  let pendingIds: Array<{
    id: string;
    automationId: string;
    action: string;
    actionConfig: unknown;
  }> = [];
  try {
    const rules = await prisma.automation.findMany({
      where: { organizationId, trigger, enabled: true },
    });
    const matching = rules.filter((r) => {
      const tc = (r.triggerConfig as TriggerConfig | null) ?? {};
      return matchTrigger(trigger, tc, context);
    });
    if (matching.length === 0) return;

    const created = await prisma.$transaction(
      matching.map((rule) =>
        prisma.automationRun.create({
          data: {
            automationId: rule.id,
            status: 'PENDING',
            contextJson: context as unknown as object,
          },
          select: { id: true, automationId: true },
        }),
      ),
    );
    pendingIds = created.map((row, i) => ({
      id: row.id,
      automationId: row.automationId,
      action: matching[i]!.action,
      actionConfig: matching[i]!.actionConfig,
    }));
  } catch {
    // DB write failed — nothing is persisted and nothing will retry.
    // Caller's primary mutation is unaffected.
    return;
  }

  // 2. Best-effort inline execution — do not await each handler here,
  //    callers only await the durability step above.
  void (async () => {
    for (const row of pendingIds) {
      await executeAndFinalize(row.id, organizationId, row.action, row.actionConfig, context);
    }
  })();
}

/**
 * Execute a single AutomationRun that is in PENDING or claimed state and
 * finalize it to SUCCESS / FAILED (with retry via scheduledAt+backoff) /
 * DEAD. Used by both the inline executor above and the drain cron.
 */
export async function executeAndFinalize(
  runId: string,
  organizationId: string,
  action: string,
  actionConfigRaw: unknown,
  context: AutomationContext,
  expectedStatus?: string,
): Promise<'SUCCESS' | 'FAILED' | 'DEAD' | 'SKIPPED'> {
  const now = new Date();
  // Bail de 5 minutes (leaseUntil). Si le worker Serverless Vercel crashe ou timeout à 60s,
  // le bail expire et le Cron de nettoyage réattribue le job.
  const newLease = new Date(now.getTime() + 5 * 60 * 1000);

  // Verrouillage Atomique (Compare-and-Swap)
  const claimed = await prisma.automationRun.updateMany({
    where: {
      id: runId,
      ...(expectedStatus
        ? {
            status: expectedStatus,
            ...(expectedStatus === 'PROCESSING' ? { leaseUntil: { lte: now } } : {}),
          }
        : {
            OR: [
              { status: 'PENDING' },
              { status: 'PROCESSING', leaseUntil: { lte: now } },
            ],
          }),
    },
    data: {
      status: 'PROCESSING',
      leaseUntil: newLease,
      attempts: { increment: 1 },
    },
  });
  if (claimed.count === 0) return 'SKIPPED'; // un autre worker détient le bail

  const current = await prisma.automationRun.findUnique({ where: { id: runId } });
  if (!current) return 'SKIPPED';

  try {
    const configObj = (actionConfigRaw as Record<string, unknown>) ?? {};
    if (configObj.workflow && typeof configObj.workflow === 'object') {
      const outcome = await executeWorkflowDAG({
        runId,
        automationId: current.automationId,
        organizationId,
        graph: configObj.workflow as unknown as WorkflowGraph,
        context:
          (current.contextJson as unknown as WorkflowExecutionContext) ??
          (context as unknown as WorkflowExecutionContext),
      });

      if (outcome === 'COMPLETED') return 'SUCCESS';
      if (outcome === 'SUSPENDED') return 'SKIPPED';
      return 'FAILED';
    }

    await executeAction(organizationId, action, (actionConfigRaw as ActionConfig) ?? {}, context);
    await prisma.$transaction([
      prisma.automationRun.update({
        where: { id: runId },
        data: {
          status: 'SUCCESS',
          errorMessage: null,
          leaseUntil: null, // Libération immédiate du jeton de bail
        },
      }),
      prisma.automation.update({
        where: { id: current.automationId },
        data: { runCount: { increment: 1 }, lastRunAt: new Date() },
      }),
    ]);
    return 'SUCCESS';
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : 'unknown';
    if (current.attempts >= current.maxAttempts) {
      await prisma.automationRun.update({
        where: { id: runId },
        data: {
          status: 'DEAD',
          errorMessage,
          leaseUntil: null, // Libération du bail sur échec définitif
        },
      });
      return 'DEAD';
    }
    // Reschedule with exponential backoff: 30s, 2m, 10m, 30m, 1h.
    const BACKOFF_MS = [30_000, 2 * 60_000, 10 * 60_000, 30 * 60_000, 60 * 60_000];
    const delay = BACKOFF_MS[Math.min(current.attempts - 1, BACKOFF_MS.length - 1)]!;
    await prisma.automationRun.update({
      where: { id: runId },
      data: {
        status: 'PENDING',
        errorMessage,
        scheduledAt: new Date(Date.now() + delay),
        leaseUntil: null, // Libération du bail en attente du prochain déclenchement
      },
    });
    return 'FAILED';
  }
}

/**
 * Drain pending AutomationRuns whose scheduledAt has elapsed, or stuck PROCESSING
 * runs (whose leaseUntil has expired) that need resurrection (zombie runs recovery).
 * Called by the cron at app/api/cron/automations-drain/route.ts every minute.
 * Returns per-outcome counters.
 */
export async function drainAutomations(batchSize = 50): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
  dead: number;
}> {
  const now = new Date();

  // 1. REQUÊTE ÉTENDUE : Sélection des PENDING et des Zombies (PROCESSING dont le bail a expiré)
  const candidates = await prisma.automationRun.findMany({
    where: {
      OR: [
        // Cas normal : en attente et l'heure est arrivée
        { status: 'PENDING', scheduledAt: { lte: now } },

        // Cas zombie : en cours de traitement, mais le bail est dépassé
        { status: 'PROCESSING', leaseUntil: { lte: now } },
      ],
    },
    orderBy: { scheduledAt: 'asc' },
    take: batchSize,
    include: { automation: { select: { organizationId: true, action: true, actionConfig: true } } },
  });

  let succeeded = 0;
  let failed = 0;
  let dead = 0;
  for (const c of candidates) {
    const outcome = await executeAndFinalize(
      c.id,
      c.automation.organizationId,
      c.automation.action,
      c.automation.actionConfig,
      (c.contextJson as unknown as AutomationContext) ?? {},
      c.status,
    );
    if (outcome === 'SUCCESS') succeeded++;
    else if (outcome === 'DEAD') dead++;
    else if (outcome === 'FAILED') failed++;
  }
  return { processed: candidates.length, succeeded, failed, dead };
}

/**
 * Evaluate the optional triggerConfig matcher. Supported matchers:
 *   DEAL_STAGE_CHANGED → { stageIds: string[] }  — only fire when the new
 *                        stageId is in this list.
 *   FORM_SUBMITTED      → { formIds: string[] }  — only fire for these forms.
 *   others              → no matcher (always fires on trigger).
 */
function matchTrigger(
  trigger: AutomationTrigger,
  config: TriggerConfig,
  context: AutomationContext,
): boolean {
  if (trigger === 'DEAL_STAGE_CHANGED') {
    const allowed = (config.stageIds as string[] | undefined) ?? [];
    if (allowed.length === 0) return true;
    return !!context.stageId && allowed.includes(context.stageId);
  }
  if (trigger === 'FORM_SUBMITTED') {
    const allowed = (config.formIds as string[] | undefined) ?? [];
    if (allowed.length === 0) return true;
    return !!context.formId && allowed.includes(context.formId);
  }
  return true;
}

async function executeAction(
  organizationId: string,
  action: string,
  config: ActionConfig,
  context: AutomationContext,
): Promise<void> {
  switch (action) {
    case 'SEND_EMAIL': {
      // Resolve recipient from contact when possible, else from config.to
      let to = typeof config.to === 'string' ? config.to : null;
      if (!to && context.contactId) {
        const c = await prisma.contact.findFirst({
          where: { id: context.contactId, organizationId },
          select: { email: true },
        });
        to = c?.email ?? null;
      }
      if (!to) throw new Error('No recipient email resolved');
      const subject = (config.subject as string | undefined) ?? 'Notification Syncrolum';
      const html = (config.html as string | undefined) ?? '<p>Hello.</p>';
      // Insert into EmailJob directly: the email-queue-drain cron picks it up.
      await prisma.emailJob.create({
        data: { to, subject, html, status: 'PENDING' },
      });
      // Also push an outbox event so observability captures it.
      try {
        await prisma.$transaction(async (tx) => {
          await enqueueOutbox(tx, {
            kind: 'email.contact_lead',
            payload: { to, subject, html },
          });
        });
      } catch {
        /* non-fatal */
      }
      return;
    }
    case 'CREATE_TASK': {
      const title = (config.title as string | undefined) ?? 'Tâche automatique';
      const dueInHours = Number(config.dueInHours ?? 24);
      const dueAt = new Date(Date.now() + dueInHours * 60 * 60 * 1000);
      await prisma.task.create({
        data: {
          organizationId,
          title,
          dueAt,
          priority: 'NORMAL',
          contactId: context.contactId ?? null,
        },
      });
      return;
    }
    case 'ADD_TAG': {
      const tag = typeof config.tag === 'string' ? config.tag : null;
      if (!tag || !context.contactId) throw new Error('ADD_TAG requires tag + contactId');
      const contact = await prisma.contact.findFirst({
        where: { id: context.contactId, organizationId },
        select: { tags: true },
      });
      if (!contact) throw new Error('Contact not found');
      if (contact.tags.includes(tag)) return;
      await prisma.contact.update({
        where: { id: context.contactId },
        data: { tags: [...contact.tags, tag] },
      });
      return;
    }
    case 'SET_CONTACT_STAGE': {
      const stage = typeof config.stage === 'string' ? config.stage : null;
      if (!stage || !context.contactId)
        throw new Error('SET_CONTACT_STAGE requires stage + contactId');
      await prisma.contact.update({
        where: { id: context.contactId },
        data: { stage },
      });
      return;
    }
    case 'SEND_SMS': {
      // Resolve phone from contact when possible, else from config.to
      let to = typeof config.to === 'string' ? config.to.trim() : null;
      let vars: Record<string, string | null> = {};
      if (context.contactId) {
        const c = await prisma.contact.findFirst({
          where: { id: context.contactId, organizationId },
          select: { phone: true, firstName: true, lastName: true },
        });
        if (c) {
          to = to ?? c.phone ?? null;
          vars = {
            first_name: c.firstName ?? '',
            last_name: c.lastName ?? '',
            full_name: [c.firstName, c.lastName].filter(Boolean).join(' ') || '',
            phone: c.phone ?? '',
          };
        }
      }
      if (!to) throw new Error('SEND_SMS: no recipient phone resolved');
      const bodyTemplate = typeof config.body === 'string' ? config.body : '';
      if (!bodyTemplate) throw new Error('SEND_SMS: missing body');
      const body = interpolate(bodyTemplate, vars);
      const result = await sendSmsForOrg({ organizationId, to, body });
      if (!result.ok) {
        throw new Error(
          `SEND_SMS failed: ${result.reason}${result.error ? ' ' + result.error : ''}`,
        );
      }
      return;
    }
    case 'ADD_NOTE': {
      const note = typeof config.note === 'string' ? config.note : null;
      if (!note || !context.contactId) throw new Error('ADD_NOTE requires note + contactId');
      const contact = await prisma.contact.findFirst({
        where: { id: context.contactId, organizationId },
        select: { notes: true },
      });
      const prefix = `[${new Date().toISOString()}] ${note}`;
      await prisma.contact.update({
        where: { id: context.contactId },
        data: { notes: contact?.notes ? `${prefix}\n\n${contact.notes}` : prefix },
      });
      return;
    }
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

export const AUTOMATION_TRIGGERS: Array<{
  slug: AutomationTrigger;
  label: string;
  description: string;
  allowsStageMatcher?: boolean;
  allowsFormMatcher?: boolean;
}> = [
  {
    slug: 'CONTACT_CREATED',
    label: 'Nouveau contact créé',
    description: "Déclenchée dès qu'un contact est ajouté au CRM.",
  },
  {
    slug: 'DEAL_WON',
    label: 'Opportunité gagnée',
    description: 'Quand un deal passe dans une étape marquée "Gagné".',
  },
  {
    slug: 'DEAL_STAGE_CHANGED',
    label: "Changement d'étape (deal)",
    description: "Quand une opportunité change d'étape dans le pipeline.",
    allowsStageMatcher: true,
  },
  {
    slug: 'FORM_SUBMITTED',
    label: 'Formulaire soumis',
    description: 'Quand un visiteur soumet un formulaire public.',
    allowsFormMatcher: true,
  },
  {
    slug: 'TASK_OVERDUE',
    label: 'Tâche en retard',
    description: "Quand une tâche TODO dépasse sa date d'échéance.",
  },
  {
    slug: 'APPOINTMENT_BOOKED',
    label: 'Rendez-vous réservé',
    description: 'Quand un contact réserve un rendez-vous dans le calendrier.',
  },
  {
    slug: 'INBOUND_SMS',
    label: 'SMS entrant reçu',
    description: "Dès réception d'un SMS envoyé par un contact.",
  },
  {
    slug: 'LINK_CLICKED',
    label: 'Lien traqué cliqué',
    description: 'Quand un contact clique sur un lien court (Trigger Link).',
  },
];

export const AUTOMATION_ACTIONS: Array<{
  slug:
    | 'SEND_EMAIL'
    | 'SEND_SMS'
    | 'CREATE_TASK'
    | 'ADD_TAG'
    | 'SET_CONTACT_STAGE'
    | 'ADD_NOTE'
    | 'WORKFLOW_DAG';
  label: string;
  description: string;
  fields: Array<{
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'number' | 'select';
    options?: string[];
    required?: boolean;
    placeholder?: string;
  }>;
}> = [
  {
    slug: 'WORKFLOW_DAG',
    label: 'Séquence Workflow DAG (GoHighLevel)',
    description:
      'Exécute un graphe complet avec délais (Wait), branches (If/Else) et actions multiples.',
    fields: [
      {
        key: 'workflowJson',
        label: 'Définition du Workflow (JSON DAG)',
        type: 'textarea',
        required: true,
        placeholder: '{"nodes": [...], "edges": [...]}',
      },
    ],
  },
  {
    slug: 'SEND_EMAIL',
    label: 'Envoyer un email',
    description: 'Envoie un email transactionnel (via Resend) au contact concerné.',
    fields: [
      {
        key: 'subject',
        label: 'Objet',
        type: 'text',
        required: true,
        placeholder: 'Bienvenue dans Syncrolum',
      },
      {
        key: 'html',
        label: 'Contenu HTML',
        type: 'textarea',
        required: true,
        placeholder: '<p>Bonjour, …</p>',
      },
    ],
  },
  {
    slug: 'SEND_SMS',
    label: 'Envoyer un SMS',
    description:
      'Envoie un SMS au contact via le routage multi-fournisseurs (fallback automatique).',
    fields: [
      {
        key: 'body',
        label: 'Message',
        type: 'textarea',
        required: true,
        placeholder: 'Bonjour {{first_name}}, votre RDV est confirmé.',
      },
      {
        key: 'to',
        label: 'Destinataire (facultatif, écrase le téléphone du contact)',
        type: 'text',
        placeholder: '+221771234567',
      },
    ],
  },
  {
    slug: 'CREATE_TASK',
    label: 'Créer une tâche',
    description: 'Crée une tâche assignée, liée au contact concerné.',
    fields: [
      {
        key: 'title',
        label: 'Titre de la tâche',
        type: 'text',
        required: true,
        placeholder: 'Appeler le nouveau lead',
      },
      { key: 'dueInHours', label: 'Échéance (heures)', type: 'number', placeholder: '24' },
    ],
  },
  {
    slug: 'ADD_TAG',
    label: 'Ajouter un tag',
    description: 'Ajoute un tag au contact (ex. VIP, Lead chaud).',
    fields: [{ key: 'tag', label: 'Tag', type: 'text', required: true, placeholder: 'VIP' }],
  },
  {
    slug: 'SET_CONTACT_STAGE',
    label: "Changer l'étape du contact",
    description: 'Fait passer le contact à une étape CRM précise.',
    fields: [
      {
        key: 'stage',
        label: 'Nouvelle étape',
        type: 'select',
        options: ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'],
        required: true,
      },
    ],
  },
  {
    slug: 'ADD_NOTE',
    label: 'Ajouter une note',
    description: 'Ajoute une note horodatée au contact.',
    fields: [
      {
        key: 'note',
        label: 'Note',
        type: 'textarea',
        required: true,
        placeholder: 'Lead qualifié automatiquement par la règle…',
      },
    ],
  },
];
