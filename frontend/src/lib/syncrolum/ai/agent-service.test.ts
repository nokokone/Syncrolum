import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ConversationalAIAgent } from './agent-service';
import { RebillingEngine } from '@/lib/syncrolum/billing/rebilling-engine';
import { sendOmnichannelMessage } from '@/lib/syncrolum/communications/dispatcher';

const mockContactFindUnique = vi.fn();
const mockSmsLogFindMany = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findUnique: (...args: unknown[]) => mockContactFindUnique(...args),
    },
    smsMessageLog: {
      findMany: (...args: unknown[]) => mockSmsLogFindMany(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/billing/rebilling-engine', () => ({
  RebillingEngine: {
    checkFunds: vi.fn(),
    chargeUsage: vi.fn(),
  },
}));

vi.mock('@/lib/syncrolum/communications/dispatcher', () => ({
  sendOmnichannelMessage: vi.fn(),
}));

describe('ConversationalAIAgent', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('aborts silently into human mode if organization has insufficient funds (pre-flight check)', async () => {
    vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(false);

    const result = await ConversationalAIAgent.processInboundMessage(
      'contact_1',
      'org_poor',
      'Combien coûte le pack de démarrage ?',
    );

    expect(result.processed).toBe(false);
    expect(result.reason).toBe('INSUFFICIENT_FUNDS');
    expect(RebillingEngine.checkFunds).toHaveBeenCalledWith('org_poor', 50);
    expect(mockContactFindUnique).not.toHaveBeenCalled();
    expect(RebillingEngine.chargeUsage).not.toHaveBeenCalled();
    expect(sendOmnichannelMessage).not.toHaveBeenCalled();
  });

  it('hydrates context, generates response in mock mode, charges brain x4, and dispatches message', async () => {
    delete process.env.OPENROUTER_API_KEY;
    vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'contact_1',
      firstName: 'Kouassi',
      lastName: 'Jean',
      phone: '+2250700000001',
      organizationId: 'org_rich',
      organization: {
        id: 'org_rich',
        name: 'Réseau Dynace Élite',
      },
    });

    mockSmsLogFindMany.mockResolvedValueOnce([
      {
        id: 'log_prev_2',
        body: "Parfait, pouvez-vous m'en dire plus ?",
        status: 'RECEIVED',
        createdAt: new Date('2026-11-17T01:00:00Z'),
      },
      {
        id: 'log_prev_1',
        body: 'Bienvenue chez Dynace Élite !',
        status: 'SENT',
        createdAt: new Date('2026-11-17T00:55:00Z'),
      },
    ]);

    vi.mocked(RebillingEngine.chargeUsage).mockResolvedValueOnce({
      success: true,
      billedCents: 24,
      profitCents: 18,
      remainingBalanceCents: 976,
      ledgerEntryId: 'ledger_ai_1',
    });

    vi.mocked(sendOmnichannelMessage).mockResolvedValueOnce({
      ok: true,
      channel: 'SMS',
      dispatchResult: {
        ok: true,
        logId: 'log_new_outbound',
        providerConfigId: 'cfg_1',
        providerMessageId: 'msg_twilio_1',
        attempts: 1,
      },
    });

    const result = await ConversationalAIAgent.processInboundMessage(
      'contact_1',
      'org_rich',
      'Comment fonctionne la rémunération ?',
      'SMS',
    );

    expect(result.processed).toBe(true);
    expect(result.replyText).toContain('Kouassi Jean');
    expect(result.tokensUsed).toBe(120);

    // Vérification de la facturation post-flight du cerveau
    expect(RebillingEngine.chargeUsage).toHaveBeenCalledWith({
      organizationId: 'org_rich',
      category: 'AI_TEXT',
      providerCostCents: 6, // Math.ceil(120 * 0.05) = 6 centimes
      markupMultiplier: 4.0,
      description: 'Agent IA DeepSeek (120 tokens)',
      metadata: {
        model: 'deepseek/deepseek-chat',
        contact_id: 'contact_1',
        tokens: 120,
      },
    });

    // Vérification de l'expédition au monde réel (qui déclenche la facturation transport)
    expect(sendOmnichannelMessage).toHaveBeenCalledWith({
      organizationId: 'org_rich',
      contactId: 'contact_1',
      channel: 'SMS',
      body: result.replyText,
      isAiGenerated: true,
    });
  });

  it('calls OpenRouter HTTP API when API key is provided and passes conversation history and system prompt', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-real-key-test';
    process.env.OPENROUTER_DEFAULT_MODEL = 'deepseek/deepseek-chat';
    vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'contact_2',
      firstName: 'Awa',
      lastName: 'Kone',
      phone: '+2217700000002',
      organizationId: 'org_test',
      organization: {
        id: 'org_test',
        name: 'Awa Success Team',
      },
    });

    mockSmsLogFindMany.mockResolvedValueOnce([
      {
        id: 'log_1',
        body: 'Oui je veux voir la présentation',
        status: 'RECEIVED',
        createdAt: new Date(),
      },
    ]);

    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                'Bonjour Awa ! Voici le lien vers notre plan 48h : https://syncrolum.app/plan48h. Dis-moi ce que tu en penses ! 🚀',
            },
          },
        ],
        usage: {
          total_tokens: 160,
        },
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    vi.mocked(RebillingEngine.chargeUsage).mockResolvedValueOnce({
      success: true,
      billedCents: 32,
      profitCents: 24,
      remainingBalanceCents: 500,
    });

    vi.mocked(sendOmnichannelMessage).mockResolvedValueOnce({
      ok: true,
      channel: 'WHATSAPP',
      dispatchResult: {
        ok: true,
        logId: 'log_wa_1',
        providerConfigId: 'cfg_wa',
        providerMessageId: 'wa_1',
        attempts: 1,
      },
    });

    const result = await ConversationalAIAgent.processInboundMessage(
      'contact_2',
      'org_test',
      "C'est quoi la prochaine étape ?",
      'WHATSAPP',
    );

    expect(result.processed).toBe(true);
    expect(result.replyText).toContain('plan 48h');
    expect(result.tokensUsed).toBe(160);

    // Vérifier l'appel à OpenRouter
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const fetchArgs = mockFetch.mock.calls[0]!;
    expect(fetchArgs[0]).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(fetchArgs[1].body);
    expect(body.model).toBe('deepseek/deepseek-chat');
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[0].content).toContain('Awa Success Team');
    expect(body.messages[0].content).toContain('Awa Kone');

    // Vérification du calcul et du débit
    // Math.ceil(160 * 0.05) = 8 centimes
    expect(RebillingEngine.chargeUsage).toHaveBeenCalledWith({
      organizationId: 'org_test',
      category: 'AI_TEXT',
      providerCostCents: 8,
      markupMultiplier: 4.0,
      description: 'Agent IA DeepSeek (160 tokens)',
      metadata: {
        model: 'deepseek/deepseek-chat',
        contact_id: 'contact_2',
        tokens: 160,
      },
    });

    // Vérifier l'expédition WhatsApp
    expect(sendOmnichannelMessage).toHaveBeenCalledWith({
      organizationId: 'org_test',
      contactId: 'contact_2',
      channel: 'WHATSAPP',
      body: result.replyText,
      isAiGenerated: true,
    });

    vi.unstubAllGlobals();
  });

  it('fails gracefully and bills 0 if OpenRouter API returns an error', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-failing-key';
    vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'contact_3',
      firstName: 'Moussa',
      lastName: '',
      phone: '+22300000000',
      organizationId: 'org_test',
      organization: {
        name: 'Moussa Network',
      },
    });

    mockSmsLogFindMany.mockResolvedValueOnce([]);

    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 503,
      text: async () => 'Service Temporarily Unavailable',
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await ConversationalAIAgent.processInboundMessage(
      'contact_3',
      'org_test',
      'Bonjour',
    );

    expect(result.processed).toBe(false);
    expect(result.error).toContain('OpenRouter API error (503)');
    expect(RebillingEngine.chargeUsage).not.toHaveBeenCalled();
    expect(sendOmnichannelMessage).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it('respects Master Kill-Switch when isEnabled is false in organization aiSettings', async () => {
    vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'contact_disabled',
      firstName: 'Amadou',
      phone: '+2250000000',
      organizationId: 'org_switched_off',
      organization: {
        id: 'org_switched_off',
        name: 'Équipe Alpha',
        ai_settings: {
          isEnabled: false,
          agentName: 'Robot',
        },
      },
    });

    const result = await ConversationalAIAgent.processInboundMessage(
      'contact_disabled',
      'org_switched_off',
      'Bonjour je veux des infos',
    );

    expect(result.processed).toBe(false);
    expect(result.reason).toBe('AI_DISABLED_BY_USER');
    expect(mockSmsLogFindMany).not.toHaveBeenCalled();
    expect(RebillingEngine.chargeUsage).not.toHaveBeenCalled();
    expect(sendOmnichannelMessage).not.toHaveBeenCalled();
  });

  it('injects custom personality, tone, objective, and rules from aiSettings into OpenRouter prompt', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-custom-settings-test';
    vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'contact_custom',
      firstName: 'Fatou',
      lastName: 'Sow',
      phone: '+221770001122',
      organizationId: 'org_custom',
      organization: {
        id: 'org_custom',
        name: 'Dynace Champions',
        ai_settings: {
          isEnabled: true,
          agentName: 'Sarah',
          tone: 'PRO',
          objective: 'CALL',
          customRules: "Ne jamais citer le prix avant d'avoir convenu d'un appel.",
        },
      },
    });

    mockSmsLogFindMany.mockResolvedValueOnce([]);

    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          { message: { content: "Bonjour Madame Sow, convenons d'un échange téléphonique." } },
        ],
        usage: { total_tokens: 110 },
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    vi.mocked(RebillingEngine.chargeUsage).mockResolvedValueOnce({
      success: true,
      billedCents: 24,
      profitCents: 18,
      remainingBalanceCents: 800,
    });

    vi.mocked(sendOmnichannelMessage).mockResolvedValueOnce({
      ok: true,
      channel: 'SMS',
      dispatchResult: { ok: true, logId: 'log_ok' },
    });

    const result = await ConversationalAIAgent.processInboundMessage(
      'contact_custom',
      'org_custom',
      'Est-ce que je peux en savoir plus ?',
      'SMS',
    );

    expect(result.processed).toBe(true);
    const fetchArgs = mockFetch.mock.calls[0]!;
    const body = JSON.parse(fetchArgs[1].body);
    const systemPromptContent = body.messages[0].content;

    expect(systemPromptContent).toContain('Tu es Sarah');
    expect(systemPromptContent).toContain('professionnel, poli et rassurant');
    expect(systemPromptContent).toContain(
      'le convaincre de réserver un appel téléphonique avec moi',
    );
    expect(systemPromptContent).toContain(
      "Ne jamais citer le prix avant d'avoir convenu d'un appel.",
    );

    vi.unstubAllGlobals();
  });
});
