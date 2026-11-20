import 'server-only';
import { prisma } from '@/lib/server/prisma';
import { enqueueOutbox } from '@/lib/server/outbox';
import { sendSmsForOrg } from '@/lib/syncrolum/sms/dispatcher';
import { log } from '@/lib/server/observability/log';
import type {
  WorkflowGraph,
  WorkflowNode,
  WorkflowExecutionContext,
  StepExecutionResult,
  ActionConfigPayload,
} from './types';
import { getNextNodes, getTriggerNode, validateWorkflowGraph, normalizeWorkflowGraph } from './dag';
import { evaluateCondition, calculateWaitTarget } from './evaluator';
import { assertSafePublicUrl } from '@/lib/syncrolum/ai/parsers/web-parser';

export type WorkflowExecutionOutcome = 'COMPLETED' | 'SUSPENDED' | 'FAILED';

function interpolate(template: string, vars: Record<string, unknown>): string {
  return template.replace(/{{\s*([\w.-]+)\s*}}/g, (_m, key: string) => {
    if (vars[key] !== undefined && vars[key] !== null) return String(vars[key]);

    if (key === 'contact.name') {
      const c = vars.contact as
        | { firstName?: string | null; lastName?: string | null; name?: string }
        | undefined;
      if (c) {
        return [c.firstName, c.lastName].filter(Boolean).join(' ') || c.name || '';
      }
    }
    if (key === 'contact.id') {
      const c = vars.contact as { id?: string } | undefined;
      if (c?.id) return c.id;
      if (vars.contactId) return String(vars.contactId);
    }
    if (key === 'distributor.name' || key === 'organization.name') {
      const org = vars.organization as
        | { name?: string; owner?: { name?: string | null } }
        | undefined;
      if (org?.owner?.name) return org.owner.name;
      if (org?.name) return org.name;
      if (vars.distributorName) return String(vars.distributorName);
    }
    if (key === 'order.amount') {
      const ord = vars.order as { amount?: number; currency?: string } | undefined;
      if (ord?.amount) return `${ord.amount.toLocaleString('fr-FR')} ${ord.currency || 'XOF'}`;
      if (vars.orderAmount) return String(vars.orderAmount);
    }

    const parts = key.split('.');
    let cur: unknown = vars;
    for (const p of parts) {
      if (cur === null || cur === undefined || typeof cur !== 'object') {
        cur = undefined;
        break;
      }
      cur = (cur as Record<string, unknown>)[p];
    }
    return cur !== null && cur !== undefined ? String(cur) : '';
  });
}

/**
 * Execute or resume a Workflow DAG state machine for an AutomationRun row.
 */
export async function executeWorkflowDAG(params: {
  runId: string;
  automationId: string;
  organizationId: string;
  graph: WorkflowGraph;
  context: WorkflowExecutionContext;
}): Promise<WorkflowExecutionOutcome> {
  const { runId, automationId, organizationId, context } = params;
  const graph = normalizeWorkflowGraph(params.graph);

  // 1. Validate graph integrity
  const validation = validateWorkflowGraph(graph);
  if (!validation.valid) {
    log.error('Invalid workflow graph', { errors: validation.errors, automationId });
    await prisma.automationRun.update({
      where: { id: runId },
      data: {
        status: 'DEAD',
        errorMessage: `Invalid graph: ${validation.errors.join('; ')}`,
        leaseUntil: null,
      },
    });
    return 'FAILED';
  }

  // 2. Fetch full entity scope (Contact, Deal, Order, Organization) to feed interpolations & condition evaluations
  const scope: Record<string, unknown> = { ...context };

  if (context.contactId) {
    const contact = await prisma.contact.findUnique({
      where: { id: context.contactId },
    });
    if (contact) {
      scope.contact = contact;
      scope.firstName = contact.firstName;
      scope.lastName = contact.lastName;
      scope.email = contact.email;
      scope.phone = contact.phone;
      scope.company = contact.company;
      scope.stage = contact.stage;
      scope.tags = contact.tags;
    }
  }

  if (context.dealId) {
    const deal = await prisma.deal.findUnique({
      where: { id: context.dealId },
      include: { stage: true },
    });
    if (deal) {
      scope.deal = deal;
      scope.dealTitle = deal.title;
      scope.dealValue = deal.valueCents ? deal.valueCents / 100 : 0;
      scope.dealStage = deal.stage?.name;
    }
  }

  if (context.orderId) {
    const order = await prisma.order.findUnique({
      where: { id: context.orderId },
      include: { product: true },
    });
    if (order) {
      scope.order = order;
      scope.orderAmount = `${order.amount.toLocaleString('fr-FR')} ${order.currency}`;
      scope.productName = order.product?.name;
    }
  }

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { owner: true },
  });
  if (organization) {
    scope.organization = organization;
    scope.distributor = {
      name: organization.owner?.name || organization.name,
    };
    scope.distributorName = organization.owner?.name || organization.name;
  }

  // 3. Resolve starting node
  const nodeMap = new Map<string, WorkflowNode>(graph.nodes.map((n) => [n.id, n]));
  const stepResults: Record<string, StepExecutionResult> = { ...(context.stepResults || {}) };

  let currentNode: WorkflowNode | null = null;

  if (context.currentStepId) {
    // Resuming from suspended step
    currentNode = nodeMap.get(context.currentStepId) ?? null;
  } else {
    // Starting fresh from trigger
    const trigger = getTriggerNode(graph);
    if (!trigger) return 'FAILED';

    stepResults[trigger.id] = {
      stepId: trigger.id,
      status: 'SUCCESS',
      executedAt: new Date().toISOString(),
    };

    const nextNodes = getNextNodes(graph, trigger.id, 'DEFAULT');
    currentNode = nextNodes[0] ?? null;
  }

  // 4. Execution loop: traverse DAG until completion or suspension (WAIT node)
  const MAX_STEPS = 100; // Safeguard against runaway graphs
  let stepsExecuted = 0;

  while (currentNode && stepsExecuted < MAX_STEPS) {
    stepsExecuted++;

    // ─── A. WAIT Node: Suspend execution ─────────────────────────────
    if (currentNode.type === 'WAIT') {
      const scheduledAt = calculateWaitTarget(
        currentNode.waitConfig || { mode: 'DELAY', amount: 1, unit: 'HOURS' },
      );
      const nextNodes = getNextNodes(graph, currentNode.id, 'DEFAULT');
      const nextStepId = nextNodes[0]?.id ?? null;

      stepResults[currentNode.id] = {
        stepId: currentNode.id,
        status: 'WAITING',
        executedAt: new Date().toISOString(),
        output: { scheduledAt: scheduledAt.toISOString(), nextStepId },
      };

      // Persist suspended state in AutomationRun
      await prisma.automationRun.update({
        where: { id: runId },
        data: {
          status: 'PENDING', // Will be picked up when scheduledAt arrives
          scheduledAt,
          leaseUntil: null,
          contextJson: {
            ...context,
            currentStepId: nextStepId,
            stepResults,
            waitingUntil: scheduledAt.toISOString(),
          } as unknown as object,
        },
      });

      log.info('Workflow execution suspended on WAIT node', {
        runId,
        automationId,
        stepId: currentNode.id,
        scheduledAt: scheduledAt.toISOString(),
        nextStepId,
      });

      return 'SUSPENDED';
    }

    // ─── B. CONDITION Node: Evaluate branching ───────────────────────
    if (currentNode.type === 'CONDITION') {
      const conditionPassed = evaluateCondition(
        currentNode.conditionConfig || { logicalOperator: 'AND', rules: [] },
        scope,
      );
      const branchKey = conditionPassed ? 'TRUE' : 'FALSE';

      stepResults[currentNode.id] = {
        stepId: currentNode.id,
        status: 'SUCCESS',
        executedAt: new Date().toISOString(),
        branchTaken: branchKey,
      };

      const nextNodes = getNextNodes(graph, currentNode.id, branchKey);
      currentNode = nextNodes[0] ?? null;
      continue;
    }

    // ─── C. ACTION Node: Execute business operation ──────────────────
    if (currentNode.type === 'ACTION') {
      try {
        await executeNodeAction(
          organizationId,
          currentNode.actionType,
          currentNode.actionConfig || {},
          scope,
        );

        stepResults[currentNode.id] = {
          stepId: currentNode.id,
          status: 'SUCCESS',
          executedAt: new Date().toISOString(),
        };
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        stepResults[currentNode.id] = {
          stepId: currentNode.id,
          status: 'FAILED',
          executedAt: new Date().toISOString(),
          error: errorMsg,
        };

        log.error('Workflow step execution failed', {
          runId,
          stepId: currentNode.id,
          action: currentNode.actionType,
          error: errorMsg,
        });

        // Fail the run on unrecoverable step error
        await prisma.automationRun.update({
          where: { id: runId },
          data: {
            status: 'FAILED',
            errorMessage: `Step ${currentNode.name || currentNode.id} failed: ${errorMsg}`,
            leaseUntil: null,
            contextJson: {
              ...context,
              currentStepId: currentNode.id,
              stepResults,
            } as unknown as object,
          },
        });

        return 'FAILED';
      }

      const nextNodes = getNextNodes(graph, currentNode.id, 'DEFAULT');
      currentNode = nextNodes[0] ?? null;
    }
  }

  // 5. Terminal State: Workflow completed successfully
  await prisma.$transaction([
    prisma.automationRun.update({
      where: { id: runId },
      data: {
        status: 'SUCCESS',
        errorMessage: null,
        leaseUntil: null,
        contextJson: {
          ...context,
          currentStepId: null,
          stepResults,
        } as unknown as object,
      },
    }),
    prisma.automation.update({
      where: { id: automationId },
      data: {
        runCount: { increment: 1 },
        lastRunAt: new Date(),
      },
    }),
  ]);

  log.info('Workflow execution completed successfully', {
    runId,
    automationId,
    stepsExecuted,
  });

  return 'COMPLETED';
}

/**
 * Executes a single business action node inside the workflow scope.
 */
async function executeNodeAction(
  organizationId: string,
  actionType: string,
  config: ActionConfigPayload,
  scope: Record<string, unknown>,
): Promise<void> {
  const contact =
    (scope.contact as
      | {
          id: string;
          email?: string | null;
          phone?: string | null;
          tags?: string[];
          notes?: string | null;
        }
      | undefined) ?? null;

  switch (actionType) {
    case 'SEND_SMS': {
      const toPhone = config.to || contact?.phone;
      if (!toPhone) throw new Error('SEND_SMS: No recipient phone number resolved');
      const rawText = config.smsBody || (config.message as string) || (config.body as string) || '';
      const text = interpolate(rawText, scope);

      const res = await sendSmsForOrg({
        organizationId,
        to: toPhone,
        body: text,
      });
      if (!res.ok) {
        throw new Error(`SEND_SMS failed: ${res.reason || 'SMS provider error'}`);
      }
      return;
    }

    case 'SEND_EMAIL': {
      const toEmail = config.to || contact?.email;
      if (!toEmail) throw new Error('SEND_EMAIL: No recipient email resolved');
      const rawSubject =
        config.emailSubject || (config.subject as string) || 'Notification Syncrolum';
      const rawBody =
        config.emailHtml || config.emailText || (config.body as string) || '<p>Bonjour,</p>';
      const subject = interpolate(rawSubject, scope);
      const html = interpolate(rawBody, scope);

      await prisma.emailJob.create({
        data: {
          to: toEmail,
          subject,
          html,
          status: 'PENDING',
        },
      });

      try {
        await prisma.$transaction(async (tx) => {
          await enqueueOutbox(tx, {
            kind: 'email.contact_lead',
            payload: { to: toEmail, subject, html },
          });
        });
      } catch {
        /* Non-fatal: email job will still drain */
      }
      return;
    }

    case 'ADD_TAG': {
      if (!contact) return;
      const tagsToAdd = (
        Array.isArray(config.tags) ? config.tags : [config.tag].filter(Boolean)
      ) as string[];
      if (tagsToAdd.length === 0) return;

      const currentTags = contact.tags || [];
      const combined = Array.from(
        new Set([...currentTags, ...tagsToAdd.map((t) => String(t).trim()).filter(Boolean)]),
      );
      if (combined.length !== currentTags.length) {
        await prisma.contact.update({
          where: { id: contact.id },
          data: { tags: combined },
        });
        if (scope.contact) {
          (scope.contact as { tags: string[] }).tags = combined;
        }
      }
      return;
    }

    case 'REMOVE_TAG': {
      if (!contact) return;
      const tag = config.tag?.trim();
      if (!tag) return;
      const currentTags = contact.tags || [];
      const filtered = currentTags.filter((t) => t !== tag);
      await prisma.contact.update({
        where: { id: contact.id },
        data: { tags: filtered },
      });
      if (scope.contact) {
        (scope.contact as { tags: string[] }).tags = filtered;
      }
      return;
    }

    case 'SET_CONTACT_STAGE': {
      if (!contact) return;
      const stage = config.stage;
      if (!stage) return;
      await prisma.contact.update({
        where: { id: contact.id },
        data: { stage },
      });
      if (scope.contact) {
        (scope.contact as { stage: string }).stage = stage;
      }
      return;
    }

    case 'CREATE_TASK': {
      const title = interpolate(config.taskTitle || 'Tâche automatisée', scope);
      const dueInHours = Number(config.dueInHours) || 24;
      const dueAt = new Date(Date.now() + dueInHours * 60 * 60 * 1000);

      await prisma.task.create({
        data: {
          organizationId,
          contactId: contact?.id ?? null,
          title,
          priority: config.taskPriority || 'NORMAL',
          dueAt,
          status: 'TODO',
        },
      });
      return;
    }

    case 'ADD_NOTE': {
      if (!contact) return;
      const noteToAdd = interpolate(config.noteText || '', scope);
      if (!noteToAdd.trim()) return;

      const timestamp = new Date().toLocaleString('fr-FR');
      const entry = `[${timestamp}] ${noteToAdd}`;
      const existing = contact.notes ? `${contact.notes}\n\n` : '';

      await prisma.contact.update({
        where: { id: contact.id },
        data: { notes: `${existing}${entry}` },
      });
      return;
    }

    case 'WEBHOOK': {
      if (!config.webhookUrl) throw new Error('WEBHOOK: URL is required');
      const safeUrl = assertSafePublicUrl(config.webhookUrl);
      const method = config.webhookMethod || 'POST';
      const headers = {
        'Content-Type': 'application/json',
        ...(config.webhookHeaders || {}),
      };
      const init: RequestInit = {
        method,
        headers,
        signal: AbortSignal.timeout(10_000), // 10s timeout
      };
      if (method === 'POST') {
        init.body = JSON.stringify(config.webhookPayload || scope);
      }

      const res = await fetch(safeUrl.toString(), init);

      if (!res.ok) {
        throw new Error(`Webhook returned HTTP ${res.status}`);
      }
      return;
    }

    default:
      log.warn(`Unknown action type: ${actionType}`);
      return;
  }
}
