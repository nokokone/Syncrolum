import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  validateWorkflowGraph,
  evaluateCondition,
  calculateWaitTarget,
  executeWorkflowDAG,
  type WorkflowGraph,
  type WorkflowExecutionContext,
} from './index';

// Mocks for database and external providers
const mockPrismaUpdate = vi.fn();
const mockPrismaTransaction = vi.fn(async (arg: unknown) => {
  if (Array.isArray(arg)) return Promise.all(arg);
  if (typeof arg === 'function') return arg({});
  return arg;
});
const mockContactFindUnique = vi.fn();
const mockContactUpdate = vi.fn();
const mockSendSmsForOrg = vi.fn();
const mockEmailCreate = vi.fn();
const mockTaskCreate = vi.fn();
const mockOrderFindUnique = vi.fn();
const mockOrgFindUnique = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    automationRun: {
      update: (...args: unknown[]) => mockPrismaUpdate('automationRun', ...args),
    },
    automation: {
      update: (...args: unknown[]) => mockPrismaUpdate('automation', ...args),
    },
    contact: {
      findUnique: (...args: unknown[]) => mockContactFindUnique(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    deal: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
    order: {
      findUnique: (...args: unknown[]) => mockOrderFindUnique(...args),
    },
    organization: {
      findUnique: (...args: unknown[]) => mockOrgFindUnique(...args),
    },
    emailJob: {
      create: (...args: unknown[]) => mockEmailCreate(...args),
    },
    task: {
      create: (...args: unknown[]) => mockTaskCreate(...args),
    },
    $transaction: (arg: unknown) => mockPrismaTransaction(arg),
  },
}));

vi.mock('@/lib/syncrolum/sms/dispatcher', () => ({
  sendSmsForOrg: (...args: unknown[]) => mockSendSmsForOrg(...args),
}));

vi.mock('@/lib/server/outbox', () => ({
  enqueueOutbox: vi.fn().mockResolvedValue({ id: 'outbox_1' }),
}));

beforeEach(() => {
  mockPrismaUpdate.mockReset();
  mockPrismaTransaction.mockReset();
  mockContactFindUnique.mockReset();
  mockContactUpdate.mockReset();
  mockSendSmsForOrg.mockReset();
  mockEmailCreate.mockReset();
  mockTaskCreate.mockReset();
  mockOrderFindUnique.mockReset();
  mockOrgFindUnique.mockReset();

  mockOrderFindUnique.mockResolvedValue(null);
  mockOrgFindUnique.mockResolvedValue({
    id: 'org_1',
    name: 'Syncrolum Agence',
    owner: { name: 'Directeur Syncrolum' },
  });

  mockPrismaTransaction.mockImplementation(async (arg: unknown) => {
    if (Array.isArray(arg)) return Promise.all(arg);
    if (typeof arg === 'function') return (arg as (tx: unknown) => Promise<unknown>)({});
    return arg;
  });
});

describe('Workflow DAG Validation (dag.ts)', () => {
  it('validates a correct linear DAG', () => {
    const graph: WorkflowGraph = {
      version: 1,
      nodes: [
        { id: 'n1', type: 'TRIGGER', triggerType: 'CONTACT_CREATED', name: 'Trigger' },
        {
          id: 'n2',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Hello' },
          name: 'SMS',
        },
      ],
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
    };

    const res = validateWorkflowGraph(graph);
    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it('rejects a graph without TRIGGER node', () => {
    const graph: WorkflowGraph = {
      version: 1,
      nodes: [
        {
          id: 'n1',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Hello' },
          name: 'SMS',
        },
      ],
      edges: [],
    };

    const res = validateWorkflowGraph(graph);
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toContain('TRIGGER');
  });

  it('rejects a graph with cycles (Kahn algorithm)', () => {
    const graph: WorkflowGraph = {
      version: 1,
      nodes: [
        { id: 'n1', type: 'TRIGGER', triggerType: 'CONTACT_CREATED', name: 'Trigger' },
        {
          id: 'n2',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Step A' },
          name: 'A',
        },
        {
          id: 'n3',
          type: 'ACTION',
          actionType: 'SEND_EMAIL',
          actionConfig: { emailSubject: 'Step B' },
          name: 'B',
        },
      ],
      edges: [
        { id: 'e1', source: 'n1', target: 'n2' },
        { id: 'e2', source: 'n2', target: 'n3' },
        { id: 'e3', source: 'n3', target: 'n2' }, // Cycle: n2 -> n3 -> n2
      ],
    };

    const res = validateWorkflowGraph(graph);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('cycle'))).toBe(true);
  });
});

describe('Workflow Condition Evaluation (evaluator.ts)', () => {
  it('evaluates EQUALS and CONTAINS conditions', () => {
    const scope = {
      contact: {
        stage: 'PROSPECT',
        tags: ['VIP', 'Newsletter'],
        email: 'test@example.com',
      },
    };

    // AND condition: stage EQUALS PROSPECT AND tags CONTAINS VIP
    const resTrue = evaluateCondition(
      {
        logicalOperator: 'AND',
        rules: [
          { field: 'contact.stage', operator: 'EQUALS', value: 'PROSPECT' },
          { field: 'contact.tags', operator: 'CONTAINS', value: 'VIP' },
        ],
      },
      scope,
    );
    expect(resTrue).toBe(true);

    // Negative condition: stage EQUALS CUSTOMER
    const resFalse = evaluateCondition(
      {
        rules: [{ field: 'contact.stage', operator: 'EQUALS', value: 'CUSTOMER' }],
      },
      scope,
    );
    expect(resFalse).toBe(false);
  });

  it('calculates future wait target date for delay', () => {
    const base = new Date('2026-11-16T10:00:00Z');
    const target2h = calculateWaitTarget({ mode: 'DELAY', amount: 2, unit: 'HOURS' }, base);
    expect(target2h.getTime() - base.getTime()).toBe(2 * 60 * 60 * 1000);

    const target3d = calculateWaitTarget({ mode: 'DELAY', amount: 3, unit: 'DAYS' }, base);
    expect(target3d.getTime() - base.getTime()).toBe(3 * 24 * 60 * 60 * 1000);
  });
});

describe('Workflow DAG State Machine Execution (engine.ts)', () => {
  it('executes a linear multi-action workflow to completion', async () => {
    mockContactFindUnique.mockResolvedValueOnce({
      id: 'c1',
      firstName: 'Awa',
      lastName: 'Fall',
      phone: '+221771234567',
      email: 'awa@example.com',
      tags: ['Prospect'],
    });

    mockSendSmsForOrg.mockResolvedValueOnce({ ok: true, logId: 'sms_1' });

    const graph: WorkflowGraph = {
      version: 1,
      nodes: [
        { id: 'trigger_1', type: 'TRIGGER', triggerType: 'CONTACT_CREATED', name: 'Start' },
        {
          id: 'step_sms',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Bienvenue {{firstName}} !' },
          name: 'Envoyer SMS de bienvenue',
        },
        {
          id: 'step_tag',
          type: 'ACTION',
          actionType: 'ADD_TAG',
          actionConfig: { tag: 'Lead qualifié' },
          name: 'Ajouter tag',
        },
      ],
      edges: [
        { id: 'e1', source: 'trigger_1', target: 'step_sms' },
        { id: 'e2', source: 'step_sms', target: 'step_tag' },
      ],
    };

    const outcome = await executeWorkflowDAG({
      runId: 'run_1',
      automationId: 'auto_1',
      organizationId: 'org_1',
      graph,
      context: { contactId: 'c1' },
    });

    expect(outcome).toBe('COMPLETED');
    expect(mockSendSmsForOrg).toHaveBeenCalledWith({
      organizationId: 'org_1',
      to: '+221771234567',
      body: 'Bienvenue Awa !',
    });
    expect(mockContactUpdate).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: { tags: ['Prospect', 'Lead qualifié'] },
    });
  });

  it('branches correctly through a CONDITION node', async () => {
    // Contact has tag 'VIP'
    mockContactFindUnique.mockResolvedValueOnce({
      id: 'c2',
      firstName: 'Babacar',
      phone: '+221779998877',
      email: 'babacar@example.com',
      tags: ['VIP'],
    });

    mockSendSmsForOrg.mockResolvedValueOnce({ ok: true, logId: 'sms_vip' });

    const graph: WorkflowGraph = {
      version: 1,
      nodes: [
        { id: 'trig', type: 'TRIGGER', triggerType: 'CONTACT_CREATED', name: 'Start' },
        {
          id: 'cond',
          type: 'CONDITION',
          name: 'Est VIP ?',
          conditionConfig: {
            rules: [{ field: 'contact.tags', operator: 'CONTAINS', value: 'VIP' }],
          },
        },
        {
          id: 'sms_vip',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Offre VIP pour vous {{firstName}}' },
          name: 'SMS VIP',
        },
        {
          id: 'sms_standard',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Offre standard' },
          name: 'SMS Standard',
        },
      ],
      edges: [
        { id: 'e1', source: 'trig', target: 'cond' },
        { id: 'e2', source: 'cond', target: 'sms_vip', sourceHandle: 'TRUE' },
        { id: 'e3', source: 'cond', target: 'sms_standard', sourceHandle: 'FALSE' },
      ],
    };

    const outcome = await executeWorkflowDAG({
      runId: 'run_2',
      automationId: 'auto_2',
      organizationId: 'org_1',
      graph,
      context: { contactId: 'c2' },
    });

    expect(outcome).toBe('COMPLETED');
    // VIP branch should be executed
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(
      expect.objectContaining({ body: 'Offre VIP pour vous Babacar' }),
    );
    // Standard branch should not be executed
    expect(mockSendSmsForOrg).not.toHaveBeenCalledWith(
      expect.objectContaining({ body: 'Offre standard' }),
    );
  });

  it('suspends on WAIT node and resumes seamlessly in next invocation', async () => {
    // Step 1: Initial invocation reaches WAIT node
    mockContactFindUnique.mockResolvedValue({
      id: 'c3',
      firstName: 'Khadija',
      phone: '+221771112233',
      email: 'khadija@example.com',
      tags: [],
    });

    mockSendSmsForOrg.mockResolvedValue({ ok: true, logId: 'sms_step1' });

    const graph: WorkflowGraph = {
      version: 1,
      nodes: [
        { id: 'trig', type: 'TRIGGER', triggerType: 'CONTACT_CREATED', name: 'Start' },
        {
          id: 'step_1',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Message 1' },
          name: 'First Message',
        },
        {
          id: 'wait_node',
          type: 'WAIT',
          name: 'Attendre 2h',
          waitConfig: { mode: 'DELAY', amount: 2, unit: 'HOURS' },
        },
        {
          id: 'step_2',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          actionConfig: { smsBody: 'Relance 2h après' },
          name: 'Second Message',
        },
      ],
      edges: [
        { id: 'e1', source: 'trig', target: 'step_1' },
        { id: 'e2', source: 'step_1', target: 'wait_node' },
        { id: 'e3', source: 'wait_node', target: 'step_2' },
      ],
    };

    // First run -> executes step_1, then halts on wait_node
    const firstOutcome = await executeWorkflowDAG({
      runId: 'run_wait_1',
      automationId: 'auto_3',
      organizationId: 'org_1',
      graph,
      context: { contactId: 'c3' },
    });

    expect(firstOutcome).toBe('SUSPENDED');
    expect(mockSendSmsForOrg).toHaveBeenCalledTimes(1);
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(expect.objectContaining({ body: 'Message 1' }));

    // Verify AutomationRun was updated with future scheduledAt and next step pointer
    expect(mockPrismaUpdate).toHaveBeenCalledWith(
      'automationRun',
      expect.objectContaining({
        where: { id: 'run_wait_1' },
        data: expect.objectContaining({
          status: 'PENDING',
          contextJson: expect.objectContaining({
            currentStepId: 'step_2',
          }),
        }),
      }),
    );

    // Step 2: The drain cron awakens the run 2 hours later
    const resumeContext: WorkflowExecutionContext = {
      contactId: 'c3',
      currentStepId: 'step_2',
      stepResults: {
        trig: { stepId: 'trig', status: 'SUCCESS', executedAt: '2026-11-16T10:00:00Z' },
        step_1: { stepId: 'step_1', status: 'SUCCESS', executedAt: '2026-11-16T10:00:01Z' },
        wait_node: { stepId: 'wait_node', status: 'WAITING', executedAt: '2026-11-16T10:00:02Z' },
      },
    };

    const secondOutcome = await executeWorkflowDAG({
      runId: 'run_wait_1',
      automationId: 'auto_3',
      organizationId: 'org_1',
      graph,
      context: resumeContext,
    });

    expect(secondOutcome).toBe('COMPLETED');
    expect(mockSendSmsForOrg).toHaveBeenCalledTimes(2);
    expect(mockSendSmsForOrg).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: 'Relance 2h après' }),
    );
  });

  it('executes the full Zero-to-Hero Onboarding DAG Workflow (ORDER_COMPLETED) with variables, 24h wait, and condition branching', async () => {
    // Exact user workflow payload
    const userWorkflowGraph: WorkflowGraph = {
      id: 'wf_onboarding_vip',
      name: 'Séquence Post-Achat : Pack Business Pro',
      trigger: {
        type: 'ORDER_COMPLETED',
        filters: {
          productId: 'prod_pack_pro_123',
        },
      },
      nodes: [
        {
          id: 'node_1_tag',
          type: 'ACTION',
          actionType: 'ADD_TAG',
          config: {
            tags: ['Client VIP', 'Pack Pro'],
          },
        },
        {
          id: 'node_2_sms',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          config: {
            message:
              "Félicitations {{contact.name}} et bienvenue dans l'équipe ! 🚀 Ton paiement de {{order.amount}} est validé. Voici ton accès pour démarrer ton Plan 48h : https://syncrolum.app/start/{{contact.id}} À très vite, {{distributor.name}}.",
          },
        },
        {
          id: 'node_3_wait',
          type: 'WAIT',
          config: {
            amount: 24,
            unit: 'HOURS',
          },
        },
        {
          id: 'node_4_condition',
          type: 'CONDITION',
          config: {
            logicalOperator: 'AND',
            rules: [
              {
                field: 'contact.tags',
                operator: 'CONTAINS',
                value: 'Plan 48h Démarré',
              },
            ],
          },
        },
        {
          id: 'node_5a_email_success',
          type: 'ACTION',
          actionType: 'SEND_EMAIL',
          config: {
            subject: 'Étape suivante validée ! 🔥',
            body: "Bravo {{contact.name}}, j'ai vu que tu avais configuré ton tunnel. On passe à l'acquisition !",
          },
        },
        {
          id: 'node_5b_sms_reminder',
          type: 'ACTION',
          actionType: 'SEND_SMS',
          config: {
            message:
              "Coucou {{contact.name}}, tu es bloqué(e) ? Je vois que tu n'as pas encore validé ton Plan 48h. Dis-moi si tu as besoin d'aide pour configurer ton tunnel !",
          },
        },
      ],
      edges: [
        { source: 'TRIGGER', target: 'node_1_tag' },
        { source: 'node_1_tag', target: 'node_2_sms' },
        { source: 'node_2_sms', target: 'node_3_wait' },
        { source: 'node_3_wait', target: 'node_4_condition' },
        { source: 'node_4_condition', sourceHandle: 'TRUE', target: 'node_5a_email_success' },
        { source: 'node_4_condition', sourceHandle: 'FALSE', target: 'node_5b_sms_reminder' },
      ],
    };

    // 1. Validation check
    const validation = validateWorkflowGraph(userWorkflowGraph);
    expect(validation.valid).toBe(true);

    // 2. Setup mock data for execution
    const mockContact = {
      id: 'c_recrue_1',
      firstName: 'Koffi',
      lastName: 'Kouassi',
      phone: '+2250701020304',
      email: 'koffi@gmail.com',
      tags: [],
    };

    const mockOrder = {
      id: 'ord_pack_1',
      amount: 25000,
      currency: 'XOF',
      status: 'PAID',
    };

    mockContactFindUnique.mockResolvedValue(mockContact);
    mockOrderFindUnique.mockResolvedValue(mockOrder);
    mockOrgFindUnique.mockResolvedValue({
      id: 'org_leader_1',
      name: 'Leader Elite CI',
      owner: { name: 'Mamadou Yeo' },
    });
    mockSendSmsForOrg.mockResolvedValue({ ok: true, logId: 'sms_ok' });

    // T=0 -> T+3s: First execution up to WAIT node
    const firstExecution = await executeWorkflowDAG({
      runId: 'run_onboarding_1',
      automationId: 'auto_onboarding_vip',
      organizationId: 'org_leader_1',
      graph: userWorkflowGraph,
      context: {
        contactId: 'c_recrue_1',
        orderId: 'ord_pack_1',
      },
    });

    expect(firstExecution).toBe('SUSPENDED');

    // Verify tag addition (both tags added)
    expect(mockContactUpdate).toHaveBeenCalledWith({
      where: { id: 'c_recrue_1' },
      data: { tags: ['Client VIP', 'Pack Pro'] },
    });

    // Verify personalized SMS sent with interpolated variables
    expect(mockSendSmsForOrg).toHaveBeenCalledTimes(1);
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(
      expect.objectContaining({
        to: '+2250701020304',
        body: expect.stringContaining('Koffi Kouassi'),
      }),
    );
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.stringContaining('25 000 XOF'),
      }),
    );
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.stringContaining('https://syncrolum.app/start/c_recrue_1'),
      }),
    );
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.stringContaining('Mamadou Yeo'),
      }),
    );

    // Verify WAIT node suspension recorded with 24h delay
    expect(mockPrismaUpdate).toHaveBeenCalledWith(
      'automationRun',
      expect.objectContaining({
        where: { id: 'run_onboarding_1' },
        data: expect.objectContaining({
          status: 'PENDING',
          contextJson: expect.objectContaining({
            currentStepId: 'node_4_condition',
          }),
        }),
      }),
    );

    // T+24h: Resumption test Branch FALSE (recrue hasn't started Plan 48h)
    mockSendSmsForOrg.mockClear();
    const resumeContextFalse: WorkflowExecutionContext = {
      contactId: 'c_recrue_1',
      orderId: 'ord_pack_1',
      currentStepId: 'node_4_condition',
      stepResults: {
        TRIGGER: { stepId: 'TRIGGER', status: 'SUCCESS', executedAt: '2026-11-16T10:00:00Z' },
        node_1_tag: { stepId: 'node_1_tag', status: 'SUCCESS', executedAt: '2026-11-16T10:00:01Z' },
        node_2_sms: { stepId: 'node_2_sms', status: 'SUCCESS', executedAt: '2026-11-16T10:00:02Z' },
        node_3_wait: {
          stepId: 'node_3_wait',
          status: 'WAITING',
          executedAt: '2026-11-16T10:00:03Z',
        },
      },
    };

    const outcomeFalse = await executeWorkflowDAG({
      runId: 'run_onboarding_1',
      automationId: 'auto_onboarding_vip',
      organizationId: 'org_leader_1',
      graph: userWorkflowGraph,
      context: resumeContextFalse,
    });

    expect(outcomeFalse).toBe('COMPLETED');
    expect(mockSendSmsForOrg).toHaveBeenCalledTimes(1);
    expect(mockSendSmsForOrg).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.stringContaining(
          "Coucou Koffi Kouassi, tu es bloqué(e) ? Je vois que tu n'as pas encore validé ton Plan 48h",
        ),
      }),
    );
    expect(mockEmailCreate).not.toHaveBeenCalled();

    // T+24h: Resumption test Branch TRUE (recrue HAS started Plan 48h)
    mockSendSmsForOrg.mockClear();
    mockEmailCreate.mockClear();
    mockContactFindUnique.mockResolvedValueOnce({
      ...mockContact,
      tags: ['Client VIP', 'Pack Pro', 'Plan 48h Démarré'],
    });

    const outcomeTrue = await executeWorkflowDAG({
      runId: 'run_onboarding_2',
      automationId: 'auto_onboarding_vip',
      organizationId: 'org_leader_1',
      graph: userWorkflowGraph,
      context: resumeContextFalse,
    });

    expect(outcomeTrue).toBe('COMPLETED');
    expect(mockEmailCreate).toHaveBeenCalledTimes(1);
    expect(mockEmailCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          to: 'koffi@gmail.com',
          subject: 'Étape suivante validée ! 🔥',
          html: expect.stringContaining(
            "Bravo Koffi Kouassi, j'ai vu que tu avais configuré ton tunnel",
          ),
        }),
      }),
    );
    expect(mockSendSmsForOrg).not.toHaveBeenCalled();
  });

  it('rejects SSRF attempts in WEBHOOK action (e.g. metadata IP or localhost)', async () => {
    const maliciousGraph: WorkflowGraph = {
      version: 1,
      nodes: [
        { id: 't1', type: 'TRIGGER', triggerType: 'CONTACT_CREATED', name: 'Start' },
        {
          id: 'a1',
          type: 'ACTION',
          actionType: 'WEBHOOK',
          actionConfig: { webhookUrl: 'http://169.254.169.254/latest/meta-data/' },
          name: 'Malicious Webhook',
        },
      ],
      edges: [{ id: 'e1', source: 't1', target: 'a1' }],
    };

    const outcome = await executeWorkflowDAG({
      runId: 'run_ssrf_test',
      automationId: 'auto_ssrf',
      organizationId: 'org_leader_1',
      graph: maliciousGraph,
      context: { contactId: 'contact_1' },
    });

    expect(outcome).toBe('FAILED');
  });
});
