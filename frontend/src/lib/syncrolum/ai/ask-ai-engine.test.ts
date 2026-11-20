/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { processAskAiPrompt } from './ask-ai-engine';
import { ASK_AI_TOOL_DECLARATIONS, executeAskAiTool } from './ask-ai-tools';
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

describe('Ask AI Engine — 10 Outils de Pilotage MLM', () => {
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

  // Outil 1 : Paiement XOF Bictorys
  it('Tool 1 — create_bictorys_payment_link: generates a Wave/OM link in XOF', async () => {
    (prisma.order.create as any).mockResolvedValue({ id: 'order_123' });
    (prisma.order.update as any).mockResolvedValue({ id: 'order_123' });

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
    expect(result.message).toMatch(/35[\s\u202F\u00A0]000 XOF/);
    expect(result.message).toContain('Kouassi');
    expect(result.actionData?.type).toBe('PAYMENT_LINK');
  });

  // Outil 2 : Fiche Synthèse 360° Contact
  it('Tool 2 — summarize_contact: summarizes prospect history before call', async () => {
    (prisma.contact.findFirst as any).mockResolvedValue({
      id: 'c_koffi',
      firstName: 'Koffi',
      lastName: 'Kouadio',
      phone: '+2250701020304',
      email: 'koffi@test.com',
      stage: 'PROSPECT',
      distributorStatus: 'PROSPECT',
      tags: ['Chaud', 'Webinaire'],
      updatedAt: new Date(),
      sponsor: { firstName: 'Moussa', lastName: 'Koné' },
      deals: [{ title: 'Adhésion Pack Pro', probability: 70, stage: { name: 'Proposition' } }],
      _count: { recruits: 0 },
    });

    const result = await executeAskAiTool('summarize_contact', { contactNameOrId: 'Koffi' }, ctx);

    expect(result.success).toBe(true);
    expect(result.message).toContain('Koffi Kouadio');
    expect(result.message).toContain('Moussa Koné');
    expect(result.message).toContain('Adhésion Pack Pro');
  });

  // Outil 3 : Upsert Contact (Statut Filleul & Parrain)
  it('Tool 3 — upsert_contact: promotes contact to Filleul under sponsor Moussa', async () => {
    (prisma.contact.findFirst as any)
      .mockResolvedValueOnce({ id: 'c_moussa', firstName: 'Moussa', lastName: 'Koné' }) // sponsor
      .mockResolvedValueOnce({ id: 'c_awa', firstName: 'Awa', lastName: 'Touré' }); // existing contact

    (prisma.contact.update as any).mockResolvedValue({
      id: 'c_awa',
      firstName: 'Awa',
      lastName: 'Touré',
      distributorStatus: 'FILLEUL',
    });

    const result = await executeAskAiTool(
      'upsert_contact',
      {
        firstName: 'Awa',
        distributorStatus: 'FILLEUL',
        sponsorName: 'Moussa',
      },
      ctx,
    );

    expect(result.success).toBe(true);
    expect(result.message).toContain('Awa Touré');
    expect(result.message).toContain('FILLEUL');
    expect(result.message).toContain('Moussa Koné');
  });

  // Outil 4 : Deals Bloqués
  it('Tool 4 — list_opportunities: lists deals inactive for 14 days', async () => {
    (prisma.deal.findMany as any).mockResolvedValue([
      {
        id: 'deal_1',
        title: 'Pack Gold',
        updatedAt: new Date(Date.now() - 15 * 86400000),
        stage: { name: 'Contacté' },
        contact: { firstName: 'Sékou', lastName: 'Bamba' },
      },
    ]);

    const result = await executeAskAiTool('list_opportunities', { inactiveDays: 14 }, ctx);

    expect(result.success).toBe(true);
    expect(result.message).toContain('Pack Gold');
    expect(result.message).toContain('Sékou Bamba');
    expect(result.message).toContain('Contacté');
  });

  // Outil 5 : Ébauche de Tunnel de Vente Lead Magnet
  it('Tool 5 — generate_funnel_draft: creates a draft Lead Magnet funnel', async () => {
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
      },
      ctx,
    );

    expect(result.success).toBe(true);
    expect(result.message).toContain('Perte de poids');
    expect(result.message).toContain('Page de Capture (Opt-In)');
  });

  // Outil 6 : Post Social Réseaux
  it('Tool 6 — draft_or_schedule_social_post: drafts a Facebook post for tomorrow at 18h', async () => {
    (prisma.socialPost.create as any).mockResolvedValue({
      id: 'post_1',
      platform: 'facebook',
      caption: 'Opportunité Dynace Global',
      status: 'SCHEDULED',
      scheduledAt: new Date(),
    });

    const result = await executeAskAiTool(
      'draft_or_schedule_social_post',
      {
        caption: 'Opportunité Dynace Global',
        platforms: ['facebook'],
        scheduledDateText: 'demain à 18h',
      },
      ctx,
    );

    expect(result.success).toBe(true);
    expect(result.message).toContain('facebook');
    expect(result.message).toContain('planifié');
  });

  // Outil 7 : Message de Groupe par Tag
  it('Tool 7 — send_bulk_tag_or_message: prepares follow-up for tag Webinaire-Nov', async () => {
    (prisma.contact.count as any).mockResolvedValue(42);

    const result = await executeAskAiTool(
      'send_bulk_tag_or_message',
      {
        targetTag: 'Webinaire-Nov',
        channel: 'WHATSAPP',
        messageText: 'Merci pour votre présence !',
      },
      ctx,
    );

    expect(result.success).toBe(true);
    expect(result.message).toContain('Webinaire-Nov');
    expect(result.message).toContain('42 destinataire(s)');
  });

  // Outil 8 : Duplication Snapshot Leader
  it('Tool 8 — create_or_list_snapshots: returns leader share code and clone stats', async () => {
    (prisma.leaderSnapshot.findMany as any).mockResolvedValue([
      {
        id: 'snap_1',
        name: 'Snapshot Pack Pro',
        shareCode: 'SYNC-LEADER-99',
        cloneCount: 18,
      },
    ]);

    const result = await executeAskAiTool('create_or_list_snapshots', { action: 'LIST' }, ctx);

    expect(result.success).toBe(true);
    expect(result.message).toContain('SYNC-LEADER-99');
    expect(result.message).toContain('18');
  });

  // Outil 9 : KPIs Hebdo & Wallet Solde
  it('Tool 9 — get_dashboard_metrics_and_wallet: returns weekly revenue and wallet balance', async () => {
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

  // Test Intégration NLP Prompt Router
  it('NLP Intent Router — automatically executes tool from natural prompt', async () => {
    (prisma.order.findMany as any).mockResolvedValue([{ amount: 100000 }]);
    (prisma.contact.count as any).mockResolvedValue(5);
    (prisma.wallet.findFirst as any).mockResolvedValue({ balanceCents: 2500000 });

    const result = await processAskAiPrompt({
      prompt: 'Quel est mon chiffre d affaires cette semaine et mon solde wallet ?',
      organizationId: ctx.organizationId,
      userId: ctx.userId,
    });

    expect(result.replyText).toMatch(/100[\s\u202F\u00A0]000 XOF/);
    expect(result.replyText).toMatch(/25[\s\u202F\u00A0]000 XOF/);
  });
});
