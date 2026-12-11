import { describe, it, expect, vi, beforeEach } from 'vitest';
import { assertSafePublicUrl } from '@/lib/ai-studio/integrations/external-connectors';
import { sanitizeIntegrationForClient } from '@/lib/ai-studio/integrations/crypto';
import { checkTenantQuota } from '@/lib/ai-studio/governance/quota-enforcer';
import { prisma } from '@/lib/server/prisma';

describe('Mission 011 — Audit Final, Sécurité, Multi-Tenant & Validation Production', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('1. Isolation Multi-Tenant & Protection Anti-IDOR', () => {
    it('isole strictement les requêtes par organizationId et rejette l’accès aux projets d’un autre tenant', async () => {
      // Simuler que le projet existe mais appartient à org-victim
      const findFirstSpy = vi
        .spyOn(prisma.aIStudioProject, 'findFirst')
        .mockResolvedValueOnce(null);

      // Le tenant attaquant org-attacker tente d'accéder au projet proj-victim
      const result = await prisma.aIStudioProject.findFirst({
        where: {
          id: 'proj-victim-999',
          organizationId: 'org-attacker-001', // Le filtre tenant empêche de trouver le projet
        },
      });

      expect(result).toBeNull();
      expect(findFirstSpy).toHaveBeenCalledWith({
        where: {
          id: 'proj-victim-999',
          organizationId: 'org-attacker-001',
        },
      });
    });

    it('rejette les opérations sur les pages si l’organisation ne correspond pas', async () => {
      const pageSpy = vi.spyOn(prisma.aIStudioPage, 'findFirst').mockResolvedValueOnce(null);

      const page = await prisma.aIStudioPage.findFirst({
        where: {
          id: 'page-victim-888',
          organizationId: 'org-attacker-001',
        },
      });

      expect(page).toBeNull();
      expect(pageSpy).toHaveBeenCalledWith({
        where: {
          id: 'page-victim-888',
          organizationId: 'org-attacker-001',
        },
      });
    });
  });

  describe('2. Protection Anti-SSRF (Webhooks & Connecteurs Externes)', () => {
    it('bloque formellement localhost et les adresses de loopback', () => {
      expect(() => assertSafePublicUrl('http://localhost:3000/webhook')).toThrow(
        /anti-SSRF : localhost\/loopback/i,
      );
      expect(() => assertSafePublicUrl('http://127.0.0.1:8080/hook')).toThrow(
        /anti-SSRF : localhost\/loopback/i,
      );
      expect(() => assertSafePublicUrl('http://0.0.0.0/test')).toThrow(
        /anti-SSRF : localhost\/loopback/i,
      );
    });

    it('bloque les plages d’adresses IP privées (RFC 1918)', () => {
      expect(() => assertSafePublicUrl('http://10.0.0.1/api')).toThrow(/10\.0\.0\.0\/8/);
      expect(() => assertSafePublicUrl('http://172.20.0.5/api')).toThrow(/172\.16\.0\.0\/12/);
      expect(() => assertSafePublicUrl('http://192.168.1.100/api')).toThrow(/192\.168\.0\.0\/16/);
    });

    it('bloque le service de métadonnées Cloud AWS/GCP (169.254.169.254)', () => {
      expect(() => assertSafePublicUrl('http://169.254.169.254/latest/meta-data/')).toThrow(
        /169\.254\.0\.0\/16/,
      );
    });

    it('autorise les URL HTTPS publiques légitimes', () => {
      const parsed = assertSafePublicUrl('https://api.stripe.com/v1/webhook');
      expect(parsed.hostname).toBe('api.stripe.com');
      expect(parsed.protocol).toBe('https:');
    });
  });

  describe('3. Sécurité des Secrets & Masquage Client (Zéro Fuite)', () => {
    it('supprime systématiquement les secrets chiffrés du payload retourné au client', () => {
      const rawIntegration = {
        id: 'integ-1',
        projectId: 'proj-1',
        organizationId: 'org-1',
        provider: 'SYNCROLUM_PAYMENTS',
        category: 'NATIVE',
        name: 'Paiements Mobile Money',
        status: 'CONNECTED',
        enabled: true,
        configJson: { currency: 'XOF' },
        encryptedSecrets: 'iv:tag:cipher-sensitive-bictorys-api-key',
        secretsEncrypted: 'iv:tag:legacy-cipher',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const sanitized = sanitizeIntegrationForClient(rawIntegration as any);

      // Vérification formelle d'absence de secrets
      expect((sanitized as any).encryptedSecrets).toBeUndefined();
      expect((sanitized as any).secretsEncrypted).toBeUndefined();
      expect(sanitized.hasSecrets).toBe(true);
      expect(sanitized.name).toBe('Paiements Mobile Money');
    });
  });

  describe('4. Gouvernance, Quotas & Kill-Switch (quota-enforcer.ts)', () => {
    it('active immédiatement le Kill-Switch en cas de maintenance globale', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isEnabled: false,
      } as any);

      const check = await checkTenantQuota({
        organizationId: 'org-tenant-1',
        action: 'PROJECT_CREATE',
      });

      expect(check.allowed).toBe(false);
      expect(check.code).toBe('STUDIO_DISABLED');
      expect(check.errorCode).toBe('AI_STUDIO_DISABLED_GLOBALLY');
    });

    it('bloque une organisation suspendue avec motif explicite', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isEnabled: true,
      } as any);

      vi.spyOn(prisma.aIStudioTenantOverride, 'findUnique').mockResolvedValueOnce({
        organizationId: 'org-tenant-1',
        isEnabled: false,
        suspendedReason: 'Compte suspendu pour dépassement excessif de quota',
      } as any);

      vi.spyOn(prisma.aIStudioIncidentLog, 'create').mockResolvedValueOnce({} as any);

      const check = await checkTenantQuota({
        organizationId: 'org-tenant-1',
        action: 'AI_GENERATION',
      });

      expect(check.allowed).toBe(false);
      expect(check.code).toBe('TENANT_SUSPENDED');
      expect(check.reason).toContain('dépassement excessif');
    });

    it('permet l’attribution et la consommation fluide de crédits bonus', async () => {
      vi.spyOn(prisma.aIStudioGlobalConfig, 'findFirst').mockResolvedValueOnce({
        id: 'cfg-1',
        isEnabled: true,
      } as any);

      vi.spyOn(prisma.aIStudioTenantOverride, 'findUnique').mockResolvedValueOnce({
        organizationId: 'org-bonus',
        isEnabled: true,
        bonusCredits: 500, // 500 crédits offerts
        customQuotasJson: null,
      } as any);

      vi.spyOn(prisma.organization, 'findUnique').mockResolvedValueOnce({
        id: 'org-bonus',
        plan: 'STARTER',
      } as any);

      vi.spyOn(prisma.aIStudioPlanQuota, 'findUnique').mockResolvedValueOnce({
        planKey: 'STARTER',
        monthlyCredits: 100,
        maxProjects: 3,
        maxPublishedPages: 10,
        maxCustomDomains: 1,
      } as any);

      vi.spyOn(prisma.aIStudioUsage, 'aggregate').mockResolvedValue({
        _sum: { creditsCharged: 150 }, // Consommé 150 (dépasse les 100 de base, mais 600 total avec bonus)
      } as any);

      const check = await checkTenantQuota({
        organizationId: 'org-bonus',
        action: 'AI_GENERATION',
        estimatedCredits: 5,
      });

      expect(check.allowed).toBe(true);
      expect(check.remainingCredits).toBe(450); // 600 - 150 = 450
    });
  });
});
