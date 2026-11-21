import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WorkflowEngine } from '@/lib/syncrolum/automations/workflow-engine';
import { WorkflowAiGenerator } from '@/lib/syncrolum/automations/workflow-ai-generator';
import type { WorkflowGraph } from '@/lib/syncrolum/automations/recipes';

// Mock Prisma
const mockFindUnique = vi.fn();
const mockFindMany = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    automationWorkflow: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      findMany: (...args: unknown[]) => mockFindMany(...args),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    contact: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    task: {
      create: (...args: unknown[]) => mockCreate(...args),
    },
    automationExecutionLog: {
      create: (...args: unknown[]) => mockCreate(...args),
    },
  },
}));

describe('Automations V2 - Moteur de Workflows & Sécurité', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('WorkflowEngine.interpolate', () => {
    it('remplace correctement les balises contact {{contact.xxx}}', () => {
      const template = 'Bonjour {{contact.firstName}}, votre email est {{contact.email}}.';
      const contact = {
        firstName: 'Amadou',
        email: 'amadou@example.com',
      };
      const result = WorkflowEngine.interpolate(template, contact);
      expect(result).toBe('Bonjour Amadou, votre email est amadou@example.com.');
    });

    it('gère proprement les balises manquantes ou vides', () => {
      const template = 'Bonjour {{contact.firstName}} {{contact.lastName}}!';
      const contact = { firstName: 'Fatou' };
      const result = WorkflowEngine.interpolate(template, contact);
      expect(result).toBe('Bonjour Fatou !');
    });
  });

  describe('WorkflowEngine.findNextNodeId', () => {
    const graph: WorkflowGraph = {
      triggers: [{ id: 'trig_1', type: 'CONTACT_CREATED', label: 'Nouveau Contact', config: {} }],
      nodes: [
        { id: 'node_1', type: 'SEND_EMAIL', label: 'Email 1', config: {} },
        { id: 'node_2', type: 'CONDITION', label: 'Si Email Ouvert', config: {} },
        { id: 'node_yes', type: 'ADD_TAG', label: 'Tag Chaud', config: {} },
        { id: 'node_no', type: 'SEND_SMS_WHATSAPP', label: 'SMS Relance', config: {} },
      ],
      edges: [
        { id: 'e1', source: 'node_1', target: 'node_2' },
        { id: 'e_yes', source: 'node_2', target: 'node_yes', sourceHandle: 'yes' },
        { id: 'e_no', source: 'node_2', target: 'node_no', sourceHandle: 'no' },
      ],
    };

    it('trouve le prochain nœud séquentiel par défaut', () => {
      const next = WorkflowEngine.findNextNodeId(graph, 'node_1');
      expect(next).toBe('node_2');
    });

    it('trouve la branche OUI pour une condition', () => {
      const nextYes = WorkflowEngine.findNextNodeId(graph, 'node_2', 'yes');
      expect(nextYes).toBe('node_yes');
    });

    it('trouve la branche NON pour une condition', () => {
      const nextNo = WorkflowEngine.findNextNodeId(graph, 'node_2', 'no');
      expect(nextNo).toBe('node_no');
    });

    it('retourne null si aucun nœud suivant n’est connecté', () => {
      const next = WorkflowEngine.findNextNodeId(graph, 'node_yes');
      expect(next).toBeNull();
    });
  });

  describe('WorkflowEngine - Prévention anti-boucle infinie (Go To max 25 sauts)', () => {
    it('interrompt l’exécution et marque le statut à FAILED après 25 sauts consécutifs', async () => {
      const loopGraph: WorkflowGraph = {
        triggers: [{ id: 't1', type: 'CONTACT_CREATED', label: 'Trigger', config: {} }],
        nodes: [
          {
            id: 'node_loop_a',
            type: 'GO_TO',
            label: 'Saut vers B',
            config: { targetNodeId: 'node_loop_b' },
          },
          {
            id: 'node_loop_b',
            type: 'GO_TO',
            label: 'Saut vers A',
            config: { targetNodeId: 'node_loop_a' },
          },
        ],
        edges: [
          { id: 'e1', source: 'node_loop_a', target: 'node_loop_b' },
          { id: 'e2', source: 'node_loop_b', target: 'node_loop_a' },
        ],
      };

      mockFindUnique.mockImplementation(({ where }) => {
        if (where.id === 'wf_loop') {
          return Promise.resolve({
            id: 'wf_loop',
            graphJson: loopGraph,
          });
        }
        if (where.id === 'contact_1') {
          return Promise.resolve({
            id: 'contact_1',
            organizationId: 'org_1',
            firstName: 'Kouassi',
            email: 'kouassi@example.com',
          });
        }
        return Promise.resolve(null);
      });

      const report = await WorkflowEngine.runWorkflowTest('wf_loop', 'contact_1', { dryRun: true });

      expect(report.success).toBe(false);
      expect(report.finalStatus).toBe('FAILED');
      expect(report.error).toContain('limite de 25 sauts dépassée');
      expect(report.totalJumps).toBe(25);
    });
  });

  describe('WorkflowAiGenerator - Fallback déterministe en français', () => {
    it('génère un workflow MLM structuré lorsque le mot mlm ou filleul est mentionné', async () => {
      const res = await WorkflowAiGenerator.generateWorkflowFromPrompt(
        'Créer un parcours d’onboarding pour nouveau filleul MLM',
      );

      expect(res.name).toContain('MLM');
      expect(res.graph.triggers.length).toBeGreaterThan(0);
      expect(res.graph.nodes.some((n) => n.type === 'SEND_EMAIL')).toBe(true);
      expect(res.graph.nodes.some((n) => n.type === 'WAIT')).toBe(true);
    });

    it('génère un workflow de relance panier / opportunité par défaut', async () => {
      const res = await WorkflowAiGenerator.generateWorkflowFromPrompt(
        'Relance après formulaire de contact',
      );

      expect(res.graph.nodes.length).toBeGreaterThan(0);
      expect(res.graph.edges.length).toBeGreaterThan(0);
    });
  });
});

describe('Validation des Paramètres Globaux - Pause Workflows', () => {
  const MAX_DURATION_MS = 15 * 24 * 60 * 60 * 1000; // 15 jours

  function validatePauseSchedules(
    schedules: Array<{ id: string; name: string; startAt: string; endAt: string }>,
  ) {
    if (schedules.length > 15) {
      return 'Le nombre maximal de plages de pause est de 15.';
    }

    const parsed = schedules.map((s) => ({
      ...s,
      startTime: new Date(s.startAt).getTime(),
      endTime: new Date(s.endAt).getTime(),
    }));

    for (const s of parsed) {
      if (s.endTime <= s.startTime) {
        return `La date de fin doit être postérieure à la date de début (${s.name}).`;
      }
      if (s.endTime - s.startTime > MAX_DURATION_MS) {
        return `La durée d'une plage de pause ne peut pas dépasser 15 jours consécutifs (${s.name}).`;
      }
    }

    parsed.sort((a, b) => a.startTime - b.startTime);
    for (let i = 1; i < parsed.length; i++) {
      const prev = parsed[i - 1]!;
      const curr = parsed[i]!;
      if (curr.startTime < prev.endTime) {
        return `Les plages de pause ne doivent pas se chevaucher : "${prev.name}" et "${curr.name}".`;
      }
    }

    return null;
  }

  it('valide des plages conformes (<= 15 jours, sans chevauchement)', () => {
    const validSchedules = [
      {
        id: '1',
        name: 'Pause 1',
        startAt: '2026-12-20T00:00:00.000Z',
        endAt: '2026-12-25T00:00:00.000Z', // 5 jours
      },
      {
        id: '2',
        name: 'Pause 2',
        startAt: '2026-12-26T00:00:00.000Z',
        endAt: '2027-01-02T00:00:00.000Z', // 7 jours
      },
    ];

    expect(validatePauseSchedules(validSchedules)).toBeNull();
  });

  it('rejette une plage de pause excédant 15 jours consécutifs', () => {
    const invalidSchedule = [
      {
        id: '1',
        name: 'Vacances trop longues',
        startAt: '2026-08-01T00:00:00.000Z',
        endAt: '2026-08-20T00:00:00.000Z', // 19 jours > 15 jours
      },
    ];

    const error = validatePauseSchedules(invalidSchedule);
    expect(error).toContain('ne peut pas dépasser 15 jours');
  });

  it('rejette des plages de pause qui se chevauchent', () => {
    const overlappingSchedules = [
      {
        id: '1',
        name: 'Pause A',
        startAt: '2026-12-20T00:00:00.000Z',
        endAt: '2026-12-28T00:00:00.000Z',
      },
      {
        id: '2',
        name: 'Pause B',
        startAt: '2026-12-25T00:00:00.000Z', // Commence avant la fin de A
        endAt: '2026-12-30T00:00:00.000Z',
      },
    ];

    const error = validatePauseSchedules(overlappingSchedules);
    expect(error).toContain('ne doivent pas se chevaucher');
  });
});
