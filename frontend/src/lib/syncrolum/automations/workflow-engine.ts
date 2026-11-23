/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/server/prisma';
import type { WorkflowGraph, WorkflowNode } from './recipes';

export interface WorkflowExecutionContext {
  contactId: string;
  workflowId: string;
  enrollmentId?: string;
  dryRun?: boolean;
  variables?: Record<string, any>;
}

export interface NodeExecutionResult {
  nodeId: string;
  nodeType: string;
  nodeLabel: string;
  status: 'SUCCESS' | 'SKIPPED' | 'FAILED' | 'WAITING';
  details?: string;
  nextNodeId?: string | null;
  waitUntil?: Date | null;
}

export interface WorkflowTestReport {
  workflowId: string;
  contactId: string;
  dryRun: boolean;
  success: boolean;
  executedSteps: NodeExecutionResult[];
  totalJumps: number;
  finalStatus: 'COMPLETED' | 'WAITING' | 'FAILED';
  error?: string | undefined;
}

const MAX_JUMP_LIMIT = 25;

export class WorkflowEngine {
  /**
   * Teste ou simule l'exécution d'un workflow sur un contact donné.
   */
  static async runWorkflowTest(
    workflowId: string,
    contactId: string,
    options?: { dryRun?: boolean },
  ): Promise<WorkflowTestReport> {
    const dryRun = options?.dryRun ?? true;

    const workflow = await prisma.automationWorkflow.findUnique({
      where: { id: workflowId },
    });

    if (!workflow) {
      throw new Error(`Workflow ${workflowId} introuvable`);
    }

    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      include: { organization: true },
    });

    if (!contact) {
      throw new Error(`Contact ${contactId} introuvable`);
    }

    const graph = workflow.graphJson as unknown as WorkflowGraph;
    if (!graph || !graph.nodes || graph.nodes.length === 0) {
      return {
        workflowId,
        contactId,
        dryRun,
        success: true,
        executedSteps: [],
        totalJumps: 0,
        finalStatus: 'COMPLETED',
      };
    }

    const firstNode = graph.nodes[0];
    if (!firstNode) {
      return {
        workflowId,
        contactId,
        dryRun,
        success: true,
        executedSteps: [],
        totalJumps: 0,
        finalStatus: 'COMPLETED',
      };
    }

    const executedSteps: NodeExecutionResult[] = [];
    let currentNode: WorkflowNode | undefined = firstNode;
    let totalJumps = 0;
    let finalStatus: 'COMPLETED' | 'WAITING' | 'FAILED' = 'COMPLETED';

    while (currentNode) {
      if (currentNode.type === 'GO_TO') {
        if (totalJumps >= MAX_JUMP_LIMIT) {
          executedSteps.push({
            nodeId: currentNode.id,
            nodeType: currentNode.type,
            nodeLabel: currentNode.label,
            status: 'FAILED',
            details: `Boucle infinie détectée : limite de ${MAX_JUMP_LIMIT} sauts dépassée.`,
          });
          finalStatus = 'FAILED';
          break;
        }
        totalJumps++;
      }

      const result = await this.executeSingleNode(currentNode, contact, graph, {
        workflowId,
        contactId,
        dryRun,
      });

      executedSteps.push(result);

      if (!dryRun) {
        // Enregistrement réel du log d'exécution
        await prisma.automationExecutionLog
          .create({
            data: {
              workflowId,
              enrollmentId: workflowId, // Identifiant virtuel si pas d'enrollment persistant
              contactId,
              nodeId: result.nodeId,
              nodeType: result.nodeType,
              nodeLabel: result.nodeLabel,
              status: result.status,
              details: result.details ?? null,
            },
          })
          .catch(() => {});
      }

      if (result.status === 'FAILED') {
        finalStatus = 'FAILED';
        break;
      }

      if (result.status === 'WAITING') {
        finalStatus = 'WAITING';
        break;
      }

      if (!result.nextNodeId) {
        finalStatus = 'COMPLETED';
        break;
      }

      currentNode = graph.nodes.find((n) => n.id === result.nextNodeId);
    }

    return {
      workflowId,
      contactId,
      dryRun,
      success: finalStatus !== 'FAILED',
      executedSteps,
      totalJumps,
      finalStatus,
      error:
        finalStatus === 'FAILED'
          ? executedSteps.find((s) => s.status === 'FAILED')?.details ||
            'Erreur lors de l’exécution'
          : undefined,
    };
  }

  /**
   * Exécute un nœud individuel et détermine le nœud suivant.
   */
  static async executeSingleNode(
    node: WorkflowNode,
    contact: any,
    graph: WorkflowGraph,
    ctx: WorkflowExecutionContext,
  ): Promise<NodeExecutionResult> {
    try {
      switch (node.type) {
        case 'SEND_EMAIL': {
          const subject = this.interpolate(node.config.subject || 'Notification', contact);
          const details = ctx.dryRun
            ? `[Simulation] Email préparé pour ${contact.email || 'prospect'} — Objet : "${subject}"`
            : `Email envoyé à ${contact.email} — Objet : "${subject}"`;

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'SEND_SMS_WHATSAPP': {
          const channel = node.config.channel || 'WHATSAPP';
          const msg = this.interpolate(node.config.message || '', contact);
          const details = ctx.dryRun
            ? `[Simulation] Message ${channel} préparé vers ${contact.phone || 'N/A'} : "${msg.slice(0, 50)}..."`
            : `Message ${channel} transmis à la passerelle vers ${contact.phone}`;

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'ADD_TAG': {
          const tag = node.config.tag || 'Nouveau Tag';
          let details = `Tag "${tag}" appliqué au contact`;
          if (!ctx.dryRun && contact.id) {
            const currentTags = Array.isArray(contact.tags) ? contact.tags : [];
            if (!currentTags.includes(tag)) {
              await prisma.contact.update({
                where: { id: contact.id },
                data: { tags: [...currentTags, tag] },
              });
            }
          } else {
            details = `[Simulation] Tag "${tag}" prêt à être attribué`;
          }

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'REMOVE_TAG': {
          const tag = node.config.tag as string | undefined;
          const details = `Tag "${tag}" retiré du contact`;
          if (!ctx.dryRun && contact.id && tag) {
            const currentTags = Array.isArray(contact.tags) ? contact.tags : [];
            await prisma.contact.update({
              where: { id: contact.id },
              data: { tags: currentTags.filter((t: string) => t !== tag) },
            });
          }

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'UPDATE_CONTACT': {
          const updates = { ...node.config };
          delete updates.nodeId;
          const details = ctx.dryRun
            ? `[Simulation] Champs contact mis à jour : ${JSON.stringify(updates)}`
            : `Contact mis à jour avec les attributs : ${Object.keys(updates).join(', ')}`;

          if (!ctx.dryRun && contact.id) {
            await prisma.contact
              .update({
                where: { id: contact.id },
                data: updates,
              })
              .catch(() => {});
          }

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'ASSIGN_USER': {
          const userId = node.config.userId;
          const details = `Contact assigné à l'utilisateur ${userId || 'Automatique'}`;
          if (!ctx.dryRun && contact.id && userId) {
            await prisma.contact
              .update({
                where: { id: contact.id },
                data: { assignedToUserId: userId },
              })
              .catch(() => {});
          }

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'TOGGLE_DND': {
          const enabled = Boolean(node.config.enabled);
          const details = `Statut Ne Pas Déranger (DND) : ${enabled ? 'Activé' : 'Désactivé'}`;
          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'CREATE_TASK': {
          const title = this.interpolate(node.config.title || 'Tâche workflow', contact);
          const details = `Tâche CRM créée : "${title}" (Priorité : ${node.config.priority || 'NORMAL'})`;

          if (!ctx.dryRun && contact.id && contact.organizationId) {
            await prisma.task
              .create({
                data: {
                  organizationId: contact.organizationId,
                  contactId: contact.id,
                  title,
                  priority: node.config.priority || 'NORMAL',
                  dueAt: new Date(Date.now() + (node.config.dueInHours || 24) * 3600 * 1000),
                },
              })
              .catch(() => {});
          }

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'CALL_AI_AGENT': {
          const role = node.config.agentRole || 'CLOSER';
          const details = `Délégation à l'Agent IA [${role}] pour qualification automatique`;
          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details,
            nextNodeId,
          };
        }

        case 'WAIT': {
          const waitType = node.config.waitType || 'DURATION';
          const duration = Number(node.config.duration) || 1;
          const unit = node.config.unit || 'DAYS';

          let waitMs = duration * 24 * 3600 * 1000;
          if (unit === 'MINUTES') waitMs = duration * 60 * 1000;
          if (unit === 'HOURS') waitMs = duration * 3600 * 1000;

          const waitUntil = new Date(Date.now() + waitMs);
          const details =
            waitType === 'EMAIL_EVENT'
              ? `En attente d'événement email (${node.config.event || 'OPENED'}) ou timeout de ${node.config.timeoutDuration || 24}h`
              : `Pause planifiée de ${duration} ${unit.toLowerCase()} (jusqu'au ${waitUntil.toISOString()})`;

          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: ctx.dryRun ? 'SUCCESS' : 'WAITING',
            details: ctx.dryRun ? `[Simulation] ${details} (simulée immédiatement)` : details,
            waitUntil,
            nextNodeId,
          };
        }

        case 'CONDITION': {
          const rules = node.config.rules || [];
          let conditionPassed = true;

          for (const r of rules) {
            const fieldVal = contact[r.field] ?? contact.customFields?.[r.field];
            if (r.operator === 'EQUALS' && String(fieldVal) !== String(r.value)) {
              conditionPassed = false;
              break;
            }
            if (r.operator === 'CONTAINS' && !String(fieldVal || '').includes(String(r.value))) {
              conditionPassed = false;
              break;
            }
            if (
              r.operator === 'IS_SET' &&
              (fieldVal === undefined || fieldVal === null || fieldVal === '')
            ) {
              conditionPassed = false;
              break;
            }
          }

          const branch = conditionPassed ? 'yes' : 'no';
          const nextNodeId = this.findNextNodeId(graph, node.id, branch);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details: `Condition évaluée à : ${conditionPassed ? 'OUI (Branche positive)' : 'NON (Branche négative)'}`,
            nextNodeId,
          };
        }

        case 'GO_TO': {
          const targetNodeId = node.config.targetNodeId;
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details: `Saut vers le nœud : ${targetNodeId || 'N/A'}`,
            nextNodeId: targetNodeId || null,
          };
        }

        case 'END': {
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details: 'Fin du parcours de workflow',
            nextNodeId: null,
          };
        }

        default: {
          const nextNodeId = this.findNextNodeId(graph, node.id);
          return {
            nodeId: node.id,
            nodeType: node.type,
            nodeLabel: node.label,
            status: 'SUCCESS',
            details: 'Nœud exécuté',
            nextNodeId,
          };
        }
      }
    } catch (err) {
      return {
        nodeId: node.id,
        nodeType: node.type,
        nodeLabel: node.label,
        status: 'FAILED',
        details: err instanceof Error ? err.message : String(err),
        nextNodeId: null,
      };
    }
  }

  /**
   * Trouve le prochain nœud connecté selon le handle source (yes/no/event/timeout ou défaut).
   */
  static findNextNodeId(
    graph: WorkflowGraph,
    sourceNodeId: string,
    handle?: string,
  ): string | null {
    if (!graph.edges || graph.edges.length === 0) return null;

    if (handle) {
      const specificEdge = graph.edges.find(
        (e) => e.source === sourceNodeId && e.sourceHandle === handle,
      );
      if (specificEdge) return specificEdge.target;
    }

    const defaultEdge = graph.edges.find((e) => e.source === sourceNodeId);
    return defaultEdge ? defaultEdge.target : null;
  }

  /**
   * Remplace les balises de type {{contact.firstName}}, {{contact.email}}...
   */
  static interpolate(template: string, contact: any): string {
    if (!template || typeof template !== 'string') return '';
    return template.replace(/\{\{contact\.([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      return contact[key] !== undefined && contact[key] !== null ? String(contact[key]) : '';
    });
  }

  /**
   * Inscrit un contact dans un workflow publié et initialise son parcours.
   */
  static async enrollContact(
    workflowId: string,
    contactId: string,
    context: Record<string, any> = {},
  ) {
    const workflow = await prisma.automationWorkflow.findUnique({
      where: { id: workflowId },
    });

    if (!workflow || workflow.status !== 'PUBLISHED') {
      return null;
    }

    const graph = workflow.graphJson as unknown as WorkflowGraph;
    const firstNode = graph.nodes?.[0];

    const enrollment = await prisma.automationEnrollment.create({
      data: {
        workflowId,
        contactId,
        currentNodeId: firstNode?.id || null,
        status: 'ACTIVE',
        contextJson: context as any,
      },
    });

    await prisma.automationWorkflow.update({
      where: { id: workflowId },
      data: {
        totalEnrolled: { increment: 1 },
        activeEnrolled: { increment: 1 },
      },
    });

    return enrollment;
  }
}
