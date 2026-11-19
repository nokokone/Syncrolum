import { describe, it, expect, beforeEach, vi } from 'vitest';
import { updateAISettings, type AISettingsPayload } from './ai-settings';

const mockUpdate = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

describe('Server Action: updateAISettings', () => {
  beforeEach(() => {
    mockUpdate.mockReset();
    mockRevalidatePath.mockReset();
  });

  const samplePayload: AISettingsPayload = {
    isAiEnabled: true,
    agentName: 'Sarah Closer',
    tone: 'PRO',
    objective: 'CALL',
    customRules: 'Ne pas mentionner de promesses de gains rapides.',
  };

  it('rejects when organizationId is missing or empty', async () => {
    const res = await updateAISettings('', samplePayload);
    expect(res.success).toBe(false);
    expect(res.error).toBe("Impossible de mettre à jour le cerveau de l'IA.");
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('persists ai_settings in Neon DB and calls revalidatePath', async () => {
    mockUpdate.mockResolvedValueOnce({
      id: 'org_123',
      ai_settings: samplePayload,
    });

    const res = await updateAISettings('org_123', samplePayload);

    expect(res.success).toBe(true);
    expect(res.message).toBe('Configuration IA sauvegardée avec succès.');
    expect(res.data).toEqual(samplePayload);

    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: 'org_123' },
      data: {
        ai_settings: samplePayload,
      },
      select: {
        id: true,
        ai_settings: true,
      },
    });

    expect(mockRevalidatePath).toHaveBeenCalledWith('/app/settings/ai');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/app/settings');
    expect(mockRevalidatePath).toHaveBeenCalledWith('/app/ai-agents');
  });

  it('handles database rejection gracefully without uncaught exceptions', async () => {
    mockUpdate.mockRejectedValueOnce(new Error('Connection reset by peer'));

    const res = await updateAISettings('org_123', samplePayload);

    expect(res.success).toBe(false);
    expect(res.error).toBe("Impossible de mettre à jour le cerveau de l'IA.");
  });
});
