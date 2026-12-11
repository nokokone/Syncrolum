import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mockFindFirstBrandVoice = vi.fn();
const mockFindFirstBrandKit = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    marketingBrandVoice: {
      findFirst: (...args: unknown[]) => mockFindFirstBrandVoice(...args),
    },
    marketingBrandKit: {
      findFirst: (...args: unknown[]) => mockFindFirstBrandKit(...args),
    },
  },
}));

import { getDefaultBrandContext } from '../brand-context';

describe('Marketing getDefaultBrandContext', () => {
  const orgId = 'org_yeo_test';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null voice and kit with empty prompt snippet when org has no brand assets', async () => {
    mockFindFirstBrandVoice.mockResolvedValue(null);
    mockFindFirstBrandKit.mockResolvedValue(null);

    const result = await getDefaultBrandContext(orgId);

    expect(result.voice).toBeNull();
    expect(result.kit).toBeNull();
    expect(result.systemPromptSnippet).toBe('');
    expect(mockFindFirstBrandVoice).toHaveBeenCalledTimes(2); // once for default, once for fallback
  });

  it('injects brand voice context and tone correctly into system prompt', async () => {
    mockFindFirstBrandVoice.mockResolvedValueOnce({
      id: 'voice_1',
      title: 'Expert Pédagogue',
      toneOfVoice: 'Direct et inspirant',
      targetAudience: 'Dirigeants PME Afrique',
      painPoints: 'Facturation lente et relances manuelles',
      brandPromise: 'Doubler vos encaissements en 30 jours',
      brandValues: 'Excellence, Transparence',
      whatBrandDoes: 'Automatisation CRM',
      differentiator: 'Paiement Mobile Money direct',
      isDefault: true,
    });
    mockFindFirstBrandKit.mockResolvedValue(null);

    const result = await getDefaultBrandContext(orgId);

    expect(result.voice).not.toBeNull();
    expect(result.voice?.title).toBe('Expert Pédagogue');
    expect(result.systemPromptSnippet).toContain('[CONTEXTE DE MARQUE & TON : Expert Pédagogue]');
    expect(result.systemPromptSnippet).toContain('- Ton : Direct et inspirant');
    expect(result.systemPromptSnippet).toContain('- Public cible : Dirigeants PME Afrique');
    expect(result.systemPromptSnippet).toContain(
      '- Promesse de marque : Doubler vos encaissements en 30 jours',
    );
  });

  it('injects visual brand kit colors and style preset into system prompt', async () => {
    mockFindFirstBrandVoice.mockResolvedValue(null);
    mockFindFirstBrandKit.mockResolvedValueOnce({
      id: 'kit_1',
      name: 'Charte Syncrolum Vert/Teal',
      presetStyle: 'LAGOON',
      colorsJson: [
        { name: 'Primaire', hex: '#0D9488' },
        { name: 'Secondaire', hex: '#0F766E' },
      ],
      typographyJson: { headingFont: 'Plus Jakarta Sans', bodyFont: 'Inter' },
      logosJson: { logoLightUrl: 'https://example.com/logo.png' },
      isDefault: true,
    });

    const result = await getDefaultBrandContext(orgId);

    expect(result.kit).not.toBeNull();
    expect(result.kit?.name).toBe('Charte Syncrolum Vert/Teal');
    expect(result.kit?.presetStyle).toBe('LAGOON');
    expect(result.kit?.typography.headingFont).toBe('Plus Jakarta Sans');
    expect(result.systemPromptSnippet).toContain('[CHARTE VISUELLE : Charte Syncrolum Vert/Teal]');
    expect(result.systemPromptSnippet).toContain('- Style : LAGOON');
    expect(result.systemPromptSnippet).toContain(
      '- Palette : Primaire: #0D9488, Secondaire: #0F766E',
    );
  });
});
