import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';
import { UsageTracker } from '@/lib/syncrolum/ai-studio/ai-engine/usage-tracker';
import { prisma } from '@/lib/server/prisma';

describe('AI Studio API & Version Manager (Couche 2)', () => {
  const fakeOrgId = 'org-test-multi-tenant-123';
  const fakeProjectId = 'proj-test-ai-studio-456';

  describe('UsageTracker', () => {
    it('autorise la consommation de crédits si la limite mensuelle n’est pas atteinte', async () => {
      // Mock prisma.aIStudioUsage.findMany
      vi.spyOn(prisma.aIStudioUsage, 'findMany').mockResolvedValueOnce([
        { creditsCharged: 5 } as any,
        { creditsCharged: 10 } as any,
      ]);

      const check = await UsageTracker.canConsumeCredits(fakeOrgId, 1);
      expect(check.allowed).toBe(true);
      expect(check.currentUsage).toBe(15);
      expect(check.remainingCredits).toBe(185); // 200 - 15
      expect(check.monthlyLimit).toBe(200);
    });

    it('bloque la consommation si le quota mensuel est dépassé', async () => {
      vi.spyOn(prisma.aIStudioUsage, 'findMany').mockResolvedValueOnce([
        { creditsCharged: 200 } as any,
      ]);

      const check = await UsageTracker.canConsumeCredits(fakeOrgId, 1);
      expect(check.allowed).toBe(false);
      expect(check.remainingCredits).toBe(0);
    });

    it('enregistre l’usage avec le monthKey au format YYYY-MM', async () => {
      const createSpy = vi.spyOn(prisma.aIStudioUsage, 'create').mockResolvedValueOnce({
        id: 'usage-1',
        organizationId: fakeOrgId,
        monthKey: '2026-11',
        creditsCharged: 1,
      } as any);

      await UsageTracker.recordUsage({
        organizationId: fakeOrgId,
        projectId: fakeProjectId,
        model: 'syncrolum-ai-test',
        operation: 'GENERATE_INITIAL',
      });

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: fakeOrgId,
            projectId: fakeProjectId,
            operation: 'GENERATE_INITIAL',
            creditsCharged: 1,
          }),
        }),
      );
    });
  });

  describe('VersionManager', () => {
    it('crée un snapshot de version complet avec numérotation incrémentale', async () => {
      vi.spyOn(prisma.aIStudioProject, 'findUnique').mockResolvedValueOnce({
        id: fakeProjectId,
        name: 'Mon Super Projet',
        designDnaJson: { primaryColor: '#0d9488' },
        pages: [
          { id: 'p1', title: 'Accueil', slug: 'home', path: '/', order: 0, isHomePage: true },
        ],
        files: [
          {
            id: 'f1',
            path: 'index.html',
            filePath: 'index.html',
            language: 'html',
            content: '<h1>Test</h1>',
          },
        ],
      } as any);

      vi.spyOn(prisma.aIStudioVersion, 'findFirst').mockResolvedValueOnce({
        versionNumber: 2,
      } as any);

      const createVerSpy = vi.spyOn(prisma.aIStudioVersion, 'create').mockResolvedValueOnce({
        id: 'ver-3',
        versionNumber: 3,
        name: 'Version 3',
        label: 'v3',
        commitMessage: 'Ajout nouvelle section',
      } as any);

      const snapshot = await VersionManager.createVersionSnapshot(fakeProjectId, {
        commitMessage: 'Ajout nouvelle section',
      });

      expect(createVerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            projectId: fakeProjectId,
            versionNumber: 3,
            label: 'v3',
            commitMessage: 'Ajout nouvelle section',
          }),
        }),
      );
      expect(snapshot.versionNumber).toBe(3);
    });

    it('refuse de lister les versions si l’organisation ne possède pas le projet (isolation multi-tenant)', async () => {
      vi.spyOn(prisma.aIStudioProject, 'findFirst').mockResolvedValueOnce(null);

      await expect(
        VersionManager.listProjectVersions(fakeProjectId, 'wrong-organization-id'),
      ).rejects.toThrow('Projet introuvable ou accès non autorisé.');
    });
  });
});
