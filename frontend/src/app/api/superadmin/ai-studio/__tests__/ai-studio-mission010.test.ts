import { describe, it, expect, vi, beforeEach } from 'vitest';
import { encryptSecret, decryptSecret, maskSecret } from '@/lib/ai-studio/governance/crypto';
import {
  checkTenantQuota,
  recordIncidentLog,
  deductCredits,
  getTenantUsageReport,
} from '@/lib/ai-studio/governance/quota-enforcer';
import { prisma } from '@/lib/server/prisma';

describe('Mission 010 — Super Admin, Gouvernance, Quotas & Monétisation', () => {
  describe('1. Sécurité Cryptographique AES-256-GCM (crypto.ts)', () => {
    it('chiffre et déchiffre fidèlement une clé secrète', () => {
      const originalKey = 'sk-or-v1-super-secret-api-key-test-12345';
      const encrypted = encryptSecret(originalKey);

      expect(encrypted).not.toBe(originalKey);
      expect(encrypted).toContain(':'); // format iv:ciphertext:tag

      const decrypted = decryptSecret(encrypted);
      expect(decrypted).toBe(originalKey);
    });

    it('masque les clés de manière sécurisée sans jamais les exposer en clair', () => {
      const masked = maskSecret('sk-or-v1-abcdef1234567890');
      expect(masked).toContain('7890');
      expect(masked).toContain('•');
      expect(maskSecret('12345')).toBe('••••••••');
      expect(maskSecret(null)).toBe('');
      expect(maskSecret('')).toBe('');
    });
  });

  describe('2. Moteur de Quotas & Gouvernance (quota-enforcer.ts)', () => {
    it('bloque toute action si le service est globalement désactivé (Kill-Switch)', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isGlobalEnabled: false,
        defaultProvider: 'openrouter',
        defaultGenerationModel: 'claude-3-7-sonnet',
        defaultRevisionModel: 'gemini-2.5-flash',
        defaultTemperature: 0.7,
        openrouterApiKeyEncrypted: null,
        geminiApiKeyEncrypted: null,
        anthropicApiKeyEncrypted: null,
        openaiApiKeyEncrypted: null,
        creditRatioPerActionJson: null,
        customGatewaysJson: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const res = await checkTenantQuota({
        organizationId: 'org-test-123',
        action: 'PROJECT_CREATE',
      });

      expect(res.allowed).toBe(false);
      expect(res.errorCode).toBe('AI_STUDIO_DISABLED_GLOBALLY');
    });

    it('bloque toute action si le tenant est individuellement suspendu', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isGlobalEnabled: true,
      } as any);

      vi.spyOn(prisma.aIStudioTenantOverride, 'findUnique').mockResolvedValueOnce({
        id: 'override-1',
        organizationId: 'org-suspended',
        isEnabled: false,
        suspensionReason: 'Facture impayée',
        bonusCredits: 0,
        customQuotasJson: null,
        customApiKeysJson: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const res = await checkTenantQuota({
        organizationId: 'org-suspended',
        action: 'AI_GENERATION',
      });

      expect(res.allowed).toBe(false);
      expect(res.errorCode).toBe('TENANT_SUSPENDED');
      expect(res.reason).toContain('Facture impayée');
    });

    it('autorise une action quand les quotas du plan le permettent', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isGlobalEnabled: true,
      } as any);

      vi.spyOn(prisma.aIStudioTenantOverride, 'findUnique').mockResolvedValueOnce(null);

      vi.spyOn(prisma.organization, 'findUnique').mockResolvedValueOnce({
        id: 'org-active',
        name: 'Mon Organisation',
        slug: 'mon-org',
        plan: 'PRO',
      } as any);

      vi.spyOn(prisma.aIStudioPlanQuota, 'findUnique').mockResolvedValueOnce({
        id: 'quota-pro',
        plan: 'PRO',
        monthlyCredits: 1000,
        maxProjects: 25,
        maxPublishedPages: 100,
        maxCustomDomains: 10,
        canUseCustomDomains: true,
        canExportCode: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      vi.spyOn(prisma.aIStudioUsage, 'aggregate').mockResolvedValueOnce({
        _sum: { creditsCharged: 50 },
      } as any);

      vi.spyOn(prisma.aIStudioProject, 'count').mockResolvedValueOnce(3);

      const res = await checkTenantQuota({
        organizationId: 'org-active',
        action: 'PROJECT_CREATE',
        estimatedCredits: 5,
      });

      expect(res.allowed).toBe(true);
      expect(res.remainingCredits).toBe(950); // 1000 - 50
    });

    it('ajoute les crédits bonus au solde disponible du tenant', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isGlobalEnabled: true,
      } as any);

      // 200 crédits bonus
      vi.spyOn(prisma.aIStudioTenantOverride, 'findUnique').mockResolvedValueOnce({
        id: 'override-2',
        organizationId: 'org-bonus',
        isEnabled: true,
        bonusCredits: 200,
        customQuotasJson: null,
      } as any);

      vi.spyOn(prisma.organization, 'findUnique').mockResolvedValueOnce({
        id: 'org-bonus',
        plan: 'STARTER',
      } as any);

      vi.spyOn(prisma.aIStudioPlanQuota, 'findUnique').mockResolvedValueOnce({
        id: 'quota-starter',
        plan: 'STARTER',
        monthlyCredits: 100,
        maxProjects: 3,
        maxPublishedPages: 10,
        maxCustomDomains: 1,
        canUseCustomDomains: true,
        canExportCode: false,
      } as any);

      vi.spyOn(prisma.aIStudioUsage, 'aggregate').mockResolvedValue({
        _sum: { creditsCharged: 120 }, // Dépasse le quota de base (100) mais couvert par le bonus (+200 = 300 total)
      } as any);

      const res = await checkTenantQuota({
        organizationId: 'org-bonus',
        action: 'AI_GENERATION',
        estimatedCredits: 10,
      });

      expect(res.allowed).toBe(true);
      expect(res.remainingCredits).toBe(180); // 300 total - 120 consommés = 180
    });
  });

  describe('3. Journalisation des Incidents et Consommation (quota-enforcer.ts)', () => {
    it('enregistre fidèlement un incident avec sévérité et action', async () => {
      const createSpy = vi.spyOn(prisma.aIStudioIncidentLog, 'create').mockResolvedValueOnce({
        id: 'incident-1',
        organizationId: 'org-test',
        action: 'PROJECT_CREATE',
        severity: 'WARN',
        errorMessage: 'Quota de projets dépassé (limite: 3)',
        metadataJson: null,
        resolved: false,
        createdAt: new Date(),
      } as any);

      await recordIncidentLog({
        organizationId: 'org-test',
        action: 'PROJECT_CREATE',
        severity: 'WARN',
        errorMessage: 'Quota de projets dépassé (limite: 3)',
      });

      expect(createSpy).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: 'org-test',
          category: 'PROJECT_CREATE',
          message: 'Quota de projets dépassé (limite: 3)',
          severity: 'WARNING',
        }),
      });
    });

    it('déduit les crédits et crée un enregistrement AIStudioUsage', async () => {
      const usageSpy = vi.spyOn(prisma.aIStudioUsage, 'create').mockResolvedValueOnce({
        id: 'usage-1',
        organizationId: 'org-test',
        projectId: 'proj-1',
        userId: 'usr-1',
        model: 'gemini-2.5-flash',
        operation: 'PROJECT_CREATE',
        creditsCharged: 5,
        costEstimate: null,
        durationMs: null,
        createdAt: new Date(),
      } as any);

      await deductCredits({
        organizationId: 'org-test',
        projectId: 'proj-1',
        credits: 5,
        operation: 'PROJECT_CREATE',
        model: 'gemini-2.5-flash',
      });

      expect(usageSpy).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: 'org-test',
          projectId: 'proj-1',
          creditsCharged: 5,
          operation: 'PROJECT_CREATE',
        }),
      });
    });
  });
});
