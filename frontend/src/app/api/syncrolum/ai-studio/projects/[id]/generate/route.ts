// POST /api/syncrolum/ai-studio/projects/[id]/generate — Exécution du Générateur de Projets (Couche 2)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { checkTenantQuota } from '@/lib/ai-studio/governance/quota-enforcer';
import { ProjectGenerator } from '@/lib/ai-studio/creation-engine/project-generator';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';
import { UsageTracker } from '@/lib/syncrolum/ai-studio/ai-engine/usage-tracker';

const GenerateRequestSchema = z.object({
  prompt: z.string().trim().max(4000).optional(),
  mode: z.enum(['INITIAL', 'EDIT']).optional(),
  targetPagePath: z.string().optional(),
  designDna: z.record(z.string(), z.any()).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const parsed = GenerateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Données de génération invalides.', 400);
    }

    // 1. Vérification du projet et permissions tenant
    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
        conversations: { take: 1 },
      },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    // 2. Vérification stricte des quotas & gouvernance AI Studio
    const quotaCheck = await checkTenantQuota({
      organizationId: auth.organizationId,
      action: 'AI_GENERATION',
      estimatedCredits: 3,
    });
    if (!quotaCheck.allowed) {
      return jsonError(
        quotaCheck.errorCode || 'QUOTA_EXCEEDED',
        quotaCheck.errorCode === 'TENANT_SUSPENDED' ? 403 : 402,
        quotaCheck.reason || 'Quota de crédits AI Studio dépassé.',
      );
    }

    // 3. Détermination du mode
    const mode =
      parsed.data.mode ||
      (project.pages.length === 0 ? 'INITIAL' : parsed.data.prompt ? 'EDIT' : 'INITIAL');

    const effectivePrompt =
      parsed.data.prompt || project.promptInitial || `Générer le projet ${project.name}`;
    const effectiveDna = (parsed.data.designDna ||
      project.designDnaJson ||
      project.designDna ||
      {}) as any;

    const generator = new ProjectGenerator();
    let generationResult;

    if (mode === 'INITIAL' || project.pages.length === 0) {
      generationResult = await generator.generateProject({
        projectType: project.projectType || project.type,
        name: project.name,
        prompt: effectivePrompt,
        designDna: effectiveDna,
        targetPagePath: parsed.data.targetPagePath,
      });
    } else {
      generationResult = await generator.applyIterativeEdit({
        currentPages: project.pages as any,
        currentFiles: project.files as any,
        prompt: effectivePrompt,
        designDna: effectiveDna,
        targetPagePath: parsed.data.targetPagePath,
      });
    }

    // 4. Persistance atomique en base de données
    const updatedProject = await prisma.$transaction(async (tx) => {
      // Nettoyer les anciennes pages et anciens fichiers pour ce projet
      await tx.aIStudioPage.deleteMany({ where: { projectId: project.id } });
      await tx.aIStudioFile.deleteMany({ where: { projectId: project.id } });

      // Insérer les nouvelles pages générées
      for (let i = 0; i < generationResult.pages.length; i++) {
        const p = generationResult.pages[i];
        if (!p) continue;
        const slug =
          p.path === '/' ? 'home' : p.path.replace(/^\//, '').replace(/[^a-zA-Z0-9_-]/g, '-');

        await tx.aIStudioPage.create({
          data: {
            projectId: project.id,
            organizationId: auth.organizationId,
            title: p.title,
            slug,
            path: p.path,
            order: p.order ?? i,
            isHomePage: p.isHomePage ?? i === 0,
            layoutTreeJson: { version: '1.0', nodes: p.sections } as any,
            contentJson: { sections: p.sections } as any,
            seoTitle: p.seoMeta?.title || `${p.title} • ${project.name}`,
            seoDescription: p.seoMeta?.description || null,
            seoMetaJson: (p.seoMeta || {}) as any,
          },
        });
      }

      // Insérer les fichiers modulaires (HTML, CSS, JS)
      for (const f of generationResult.files) {
        await tx.aIStudioFile.create({
          data: {
            projectId: project.id,
            organizationId: auth.organizationId,
            path: f.filePath,
            filePath: f.filePath,
            language: f.language,
            content: f.content,
            fileType: f.language === 'javascript' ? 'js' : f.language,
            sizeBytes: Buffer.byteLength(f.content, 'utf8'),
          },
        });
      }

      // Mettre à jour le projet (status READY, designDna)
      await tx.aIStudioProject.update({
        where: { id: project.id },
        data: {
          status: 'READY',
          designDna: effectiveDna,
          designDnaJson: effectiveDna,
          updatedAt: new Date(),
        },
      });

      // 5. Sauvegarder automatiquement un instantané de version
      const lastVer = await tx.aIStudioVersion.findFirst({
        where: { projectId: project.id },
        orderBy: { versionNumber: 'desc' },
      });
      const nextVerNum = (lastVer?.versionNumber || 0) + 1;

      await tx.aIStudioVersion.create({
        data: {
          projectId: project.id,
          versionNumber: nextVerNum,
          name: `Version ${nextVerNum}`,
          label: `v${nextVerNum}`,
          commitMessage: generationResult.summary,
          snapshotJson: {
            versionNumber: nextVerNum,
            pages: generationResult.pages,
            files: generationResult.files,
            designDna: effectiveDna,
            timestamp: new Date().toISOString(),
          } as any,
          createdBy: 'AI Studio Generator',
        },
      });

      // 6. Historiser dans la conversation si présente
      let conv = project.conversations[0];
      if (!conv) {
        conv = await tx.aIStudioConversation.create({
          data: {
            projectId: project.id,
            title: project.name,
          },
        });
      }

      await tx.aIStudioMessage.create({
        data: {
          conversationId: conv.id,
          role: 'assistant',
          content: generationResult.summary,
          actionType: 'GENERATE_PROJECT',
          metadataJson: {
            pagesCount: generationResult.pages.length,
            filesCount: generationResult.files.length,
            summary: generationResult.summary,
            mode,
          } as any,
        },
      });

      // Recharger le projet avec ses relations
      return tx.aIStudioProject.findUnique({
        where: { id: project.id },
        include: {
          pages: { orderBy: { order: 'asc' } },
          files: { orderBy: { path: 'asc' } },
          versions: { orderBy: { versionNumber: 'desc' }, take: 10 },
          conversations: {
            include: { messages: { orderBy: { createdAt: 'asc' } } },
            take: 1,
          },
        },
      });
    });

    // 7. Enregistrer la consommation de crédits
    await UsageTracker.recordUsage({
      organizationId: auth.organizationId,
      userId: auth.userId,
      projectId: project.id,
      model: 'syncrolum-ai-creation-v2',
      operation: mode === 'INITIAL' ? 'GENERATE_INITIAL' : 'REVISE_PAGE',
      creditsCharged: 1,
    });

    return NextResponse.json({
      success: true,
      project: updatedProject,
      summary: generationResult.summary,
      pagesCount: generationResult.pages.length,
      filesCount: generationResult.files.length,
      suggestedNextSteps: generationResult.suggestedNextSteps,
    });
  });
}
