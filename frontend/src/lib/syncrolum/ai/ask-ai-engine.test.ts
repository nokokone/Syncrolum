/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { processAskAiPrompt } from './ask-ai-engine';
import { ASK_AI_TOOL_DECLARATIONS, executeAskAiTool } from './ask-ai-tools';
import { recordAiUsageAndDebitWallet } from './ai-billing';
import { prisma } from '@/lib/server/prisma';

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    deal: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    pipelineStage: {
      findFirst: vi.fn(),
    },
    order: {
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
    },
    funnel: {
      create: vi.fn(),
    },
    socialPost: {
      create: vi.fn(),
    },
    aiAgent: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    leaderSnapshot: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
    },
    wallet: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    aiUsageLog: {
      create: vi.fn(),
    },
    ledgerEntry: {
      create: vi.fn(),
    },
  },
}));

vi.mock('@/lib/server/payments/provider-singleton', () => ({
  getProvider: () => ({
    charge: vi.fn().mockResolvedValue({
      providerChargeId: 'ch_test_123',
      paymentUrl: 'https://pay.bictorys.com/test_123',
    }),
  }),
  breaker: {
    execute: (fn: any) => fn(),
  },
}));

describe('Ask AI Engine — 10 Outils de Pilotage MLM & 3 Garde-Fous Techniques', () => {
  const ctx = {
    organizationId: 'org_test_mlm',
    userId: 'user_leader_1',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes the 10 prioritized tools in ASK_AI_TOOL_DECLARATIONS', () => {
    expect(ASK_AI_TOOL_DECLARATIONS.length).toBeGreaterThanOrEqual(10);
    const names = ASK_AI_TOOL_DECLARATIONS.map((t) => t.name);
    expect(names).toContain('search_contacts');
    expect(names).toContain('upsert_contact');
    expect(names).toContain('summarize_contact');
    expect(names).toContain('list_opportunities');
    expect(names).toContain('move_opportunity_stage');
    expect(names).toContain('create_bictorys_payment_link');
    expect(names).toContain('generate_funnel_draft');
    expect(names).toContain('draft_or_schedule_social_post');
    expect(names).toContain('send_bulk_tag_or_message');
    expect(names).toContain('configure_ai_agent_or_rag');
    expect(names).toContain('create_or_list_snapshots');
    expect(names).toContain('get_dashboard_metrics_and_wallet');
  });

  // ─── GARDE-FOU 1 : CONFIRMATION HUMAINE OBLIGATOIRE (requiresConfirmation) ───

  describe('Garde-Fou 1 : Confirmation Humaine Obligatoire', () => {
    it('bloque la création réelle de lien Bictorys sans confirmation et retourne une carte interactive', async () => {
      const result = await executeAskAiTool(
        'create_bictorys_payment_link',
        {
          amountXof: 35000,
          recipientName: 'Kouassi',
          title: 'Pack Leader',
        },
        ctx,
      );

      expect(result.success).toBe(true);
      expect(result.requiresConfirmation).toBe(true);
      expect(result.actionData?.type).toBe('CONFIRMATION_REQUIRED');
      expect(result.actionData?.confirmLabel).toBe('Approuver');
      expect(result.actionData?.cancelLabel).toBe('Annuler');
      expect(result.message).toContain('Confirmation requise');
      expect(result.message).toMatch(/35[\s\u202F\u00A0]000 XOF/);
      // Aucune commande créée en base sans confirmation
      expect(prisma.order.create).not.toHaveBeenCalled();
    });

    it('exécute la création réelle de lien Bictorys quand confirmed: true est fourni', async () => {
      (prisma.order.create as any).mockResolvedValue({ id: 'order_123' });
      (prisma.order.update as any).mockResolvedValue({ id: 'order_123' });

      const result = await executeAskAiTool(
        'create_bictorys_payment_link',
        {
          amountXof: 35000,
          recipientName: 'Kouassi',
          title: 'Pack Leader',
          confirmed: true,
        },
        ctx,
      );

      expect(result.success).toBe(true);
      expect(result.requiresConfirmation).toBeUndefined();
      expect(result.actionData?.type).toBe('PAYMENT_LINK');
      expect(prisma.order.create).toHaveBeenCalled();
    });

    it('bloque le déplacement d opportunité sans confirmation et l applique dès approbation', async () => {
      (prisma.deal.findFirst as any).mockResolvedValue({
        id: 'deal_1',
        title: 'Adhésion Pack Pro',
        pipelineId: 'pipe_1',
      });
      (prisma.pipelineStage.findFirst as any).mockResolvedValue({
        id: 'stage_relance',
        name: 'Relance',
      });

      // 1. Sans confirmation
      const pendingResult = await executeAskAiTool(
        'move_opportunity_stage',
        {
          dealIdOrTitle: 'Adhésion Pack Pro',
          targetStageName: 'Relance',
        },
        ctx,
      );

      expect(pendingResult.requiresConfirmation).toBe(true);
      expect(pendingResult.actionData?.type).toBe('CONFIRMATION_REQUIRED');
      expect(prisma.deal.update).not.toHaveBeenCalled();

      // 2. Avec approbation (confirmed: true)
      (prisma.deal.update as any).mockResolvedValue({
        id: 'deal_1',
        title: 'Adhésion Pack Pro',
        stage: { name: 'Relance' },
      });

      const confirmedResult = await executeAskAiTool(
        'move_opportunity_stage',
        {
          dealIdOrTitle: 'deal_1',
          targetStageName: 'Relance',
          confirmed: true,
        },
        ctx,
      );

      expect(confirmedResult.requiresConfirmation).toBeUndefined();
      expect(confirmedResult.actionData?.type).toBe('DEAL_MOVED');
      expect(prisma.deal.update).toHaveBeenCalled();
    });

    it('bloque l envoi en masse de relances WhatsApp sans confirmation préalable', async () => {
      (prisma.contact.count as any).mockResolvedValue(42);

      // Sans confirmation
      const pending = await executeAskAiTool(
        'send_bulk_tag_or_message',
        {
          targetTag: 'Webinaire-Nov',
          channel: 'WHATSAPP',
          messageText: 'Merci pour votre présence !',
        },
        ctx,
      );

      expect(pending.requiresConfirmation).toBe(true);
      expect(pending.actionData?.type).toBe('CONFIRMATION_REQUIRED');
      expect(pending.message).toContain('42 contact(s)');

      // Avec approbation
      const approved = await executeAskAiTool(
        'send_bulk_tag_or_message',
        {
          targetTag: 'Webinaire-Nov',
          channel: 'WHATSAPP',
          messageText: 'Merci pour votre présence !',
          confirmed: true,
        },
        ctx,
      );

      expect(approved.requiresConfirmation).toBeUndefined();
      expect(approved.actionData?.type).toBe('BROADCAST_PREPARED');
      expect(approved.message).toContain('Campagne de diffusion préparée');
    });

    it('exécute les outils de LECTURE immédiatement sans exiger de confirmation', async () => {
      (prisma.contact.findFirst as any).mockResolvedValue({
        id: 'c_koffi',
        firstName: 'Koffi',
        lastName: 'Kouadio',
        phone: '+2250701020304',
        email: 'koffi@test.com',
        mlmRole: 'PROSPECT',
        tags: ['Chaud'],
        updatedAt: new Date(),
        sponsor: { firstName: 'Moussa', lastName: 'Koné' },
        deals: [{ title: 'Adhésion', probability: 70, stage: { name: 'Proposition' } }],
        _count: { downline: 0 },
      });

      const result = await executeAskAiTool('summarize_contact', { contactNameOrId: 'Koffi' }, ctx);

      expect(result.success).toBe(true);
      expect(result.requiresConfirmation).toBeUndefined();
      expect(result.actionData?.type).toBe('CONTACT_SUMMARY');
      expect(result.message).toContain('Koffi Kouadio');
    });
  });

  // ─── GARDE-FOU 2 : SÉCURITÉ MULTI-TENANT STRICTE ───

  describe('Garde-Fou 2 : Sécurité Multi-Tenant Stricte', () => {
    it('filtre toujours strictement les requêtes par organizationId sans se baser sur les entrées LLM', async () => {
      (prisma.contact.findMany as any).mockResolvedValue([]);

      await executeAskAiTool(
        'search_contacts',
        {
          query: 'Awa',
          // Tentative d injection d un autre organizationId dans les arguments
          organizationId: 'malicious_org_id',
        },
        ctx,
      );

      // Vérifie que Prisma a été appelé avec le organizationId du contexte serveur (ctx)
      expect(prisma.contact.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            organizationId: ctx.organizationId,
          }),
        }),
      );
    });
  });

  // ─── GARDE-FOU 3 : PERSISTANCE & FACTURATION XOF TRANSPARENTE ───

  describe('Garde-Fou 3 : Persistance & Facturation XOF Transparente', () => {
    it('enregistre l usage dans AiUsageLog et débite transparentement le Wallet XOF', async () => {
      (prisma.aiUsageLog.create as any).mockResolvedValue({ id: 'log_usage_1' });
      (prisma.wallet.findFirst as any).mockResolvedValue({
        id: 'wallet_1',
        currency: 'XOF',
        balanceCents: 500000, // 5 000 XOF
      });
      (prisma.wallet.update as any).mockResolvedValue({ id: 'wallet_1' });
      (prisma.ledgerEntry.create as any).mockResolvedValue({ id: 'ledger_1' });

      const billingResult = await recordAiUsageAndDebitWallet({
        organizationId: ctx.organizationId,
        promptTokens: 150,
        completionTokens: 350,
        latencyMs: 420,
        description: 'Inférence Test Copilote',
      });

      expect(billingResult.success).toBe(true);
      expect(billingResult.totalTokens).toBe(500);
      expect(billingResult.billedCents).toBe(100); // 500 tokens * 0.2 = 100 centimes = 1 XOF
      expect(billingResult.billedXof).toBe(1);

      // Vérification des appels Prisma
      expect(prisma.aiUsageLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: ctx.organizationId,
            promptTokens: 150,
            completionTokens: 350,
            billedCents: 100,
          }),
        }),
      );

      expect(prisma.wallet.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'wallet_1' },
          data: {
            balanceCents: { decrement: 100 },
          },
        }),
      );

      expect(prisma.ledgerEntry.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            walletId: 'wallet_1',
            type: 'DEBIT',
            amountCents: 100,
            serviceCategory: 'AI_TEXT',
          }),
        }),
      );
    });
  });

  // ─── TESTS DES AUTRES OUTILS & ROUTEUR NLP ───

  describe('Autres Outils & Intégration', () => {
    it('Tool — generate_funnel_draft: crée le tunnel avec confirmation', async () => {
      (prisma.funnel.create as any).mockResolvedValue({
        id: 'funnel_1',
        name: 'Tunnel Lead Magnet Perte de Poids',
        slug: 'tunnel-lead-magnet-perte-de-poids-1234',
        steps: [{ name: 'Page de Capture (Opt-In)' }, { name: 'Page de Confirmation & WhatsApp' }],
      });

      const result = await executeAskAiTool(
        'generate_funnel_draft',
        {
          name: 'Tunnel Lead Magnet Perte de Poids',
          topic: 'Perte de poids',
          confirmed: true,
        },
        ctx,
      );

      expect(result.success).toBe(true);
      expect(result.message).toContain('Perte de poids');
      expect(result.actionData?.type).toBe('FUNNEL_CREATED');
    });

    it('Tool — get_dashboard_metrics_and_wallet: retourne les revenus hebdos et solde wallet', async () => {
      (prisma.order.findMany as any).mockResolvedValue([{ amount: 35000 }, { amount: 25000 }]);
      (prisma.contact.count as any).mockResolvedValue(15);
      (prisma.wallet.findFirst as any).mockResolvedValue({
        balanceCents: 1500000, // 15 000 XOF
      });

      const result = await executeAskAiTool(
        'get_dashboard_metrics_and_wallet',
        { period: 'WEEK' },
        ctx,
      );

      expect(result.success).toBe(true);
      expect(result.message).toMatch(/60[\s\u202F\u00A0]000 XOF/);
      expect(result.message).toContain('15 contact(s)');
      expect(result.message).toMatch(/15[\s\u202F\u00A0]000 XOF/);
    });

    it('NLP Intent Router — exécute automatiquement les outils de lecture et requiert confirmation sur écriture', async () => {
      (prisma.order.findMany as any).mockResolvedValue([{ amount: 100000 }]);
      (prisma.contact.count as any).mockResolvedValue(5);
      (prisma.wallet.findFirst as any).mockResolvedValue({ balanceCents: 2500000 });

      // Requête de lecture -> exécution immédiate
      const readResult = await processAskAiPrompt({
        prompt: 'Quel est mon chiffre d affaires cette semaine et mon solde wallet ?',
        organizationId: ctx.organizationId,
        userId: ctx.userId,
      });

      expect(readResult.replyText).toMatch(/100[\s\u202F\u00A0]000 XOF/);
      expect(readResult.replyText).toMatch(/25[\s\u202F\u00A0]000 XOF/);

      // Requête d écriture (création de lien Bictorys) -> retourne carte de confirmation
      const writeResult = await processAskAiPrompt({
        prompt: 'Génère un lien Wave de 35 000 XOF pour Kouassi',
        organizationId: ctx.organizationId,
        userId: ctx.userId,
      });

      expect(writeResult.replyText).toContain('Confirmation requise');
      expect(writeResult.actionData?.type).toBe('CONFIRMATION_REQUIRED');
      expect(writeResult.actionData?.confirmLabel).toBe('Approuver');
    });
  });
});
