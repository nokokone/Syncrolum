// POST /api/syncrolum/ai-studio/projects/[id]/rollback — Restore a previous version snapshot
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const RollbackSchema = z.object({
  versionId: z.string().min(1),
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
    const body = await req.json().catch(() => null);
    const parsed = RollbackSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Veuillez spécifier l’identifiant de la version à restaurer.', 400);
    }

    const { versionId } = parsed.data;

    // 1. Vérifier l'appartenance du projet
    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    // 2. Récupérer la version snapshot
    const version = await prisma.aIStudioVersion.findFirst({
      where: { id: versionId, projectId: project.id },
    });

    if (!version || !version.snapshotJson) {
      return jsonError('Version cible introuvable ou corrompue.', 404);
    }

    const snapshot = version.snapshotJson as {
      pages?: Array<{
        title: string;
        slug: string;
        order: number;
        isHomePage: boolean;
        layoutTreeJson?: any;
        seoTitle?: string | null;
        seoDescription?: string | null;
      }>;
      files?: Array<{
        path: string;
        content: string;
        fileType?: string;
        sizeBytes?: number;
      }>;
      designDna?: any;
    };

    const pages = Array.isArray(snapshot?.pages) ? snapshot.pages : [];
    if (pages.length === 0) {
      return jsonError('Instantané invalide : aucune page présente.', 400);
    }

    // 3. Transaction atomique de restauration
    await prisma.$transaction(
      async (tx) => {
        // Supprimer les pages actuelles et fichiers actuels
        await tx.aIStudioPage.deleteMany({ where: { projectId: project.id } });
        await tx.aIStudioFile.deleteMany({ where: { projectId: project.id } });

        // Recréer les pages restaurées
        for (let i = 0; i < pages.length; i++) {
          const p = pages[i];
          if (!p) continue;
          await tx.aIStudioPage.create({
            data: {
              projectId: project.id,
              title: p.title,
              slug: p.slug,
              order: p.order ?? i,
              isHomePage: p.isHomePage ?? i === 0,
              layoutTreeJson: p.layoutTreeJson ?? { version: '1.0', nodes: [] },
              seoTitle: p.seoTitle ?? null,
              seoDescription: p.seoDescription ?? null,
            },
          });
        }

        // Recréer les fichiers restaurés
        if (Array.isArray(snapshot.files)) {
          for (const f of snapshot.files) {
            if (!f) continue;
            await tx.aIStudioFile.create({
              data: {
                projectId: project.id,
                path: f.path,
                content: f.content,
                fileType: f.fileType ?? 'html',
                sizeBytes: f.sizeBytes ?? f.content.length,
              },
            });
          }
        }

        // Mettre à jour le designDna et le timestamp du projet
        await tx.aIStudioProject.update({
          where: { id: project.id },
          data: {
            designDna: snapshot.designDna ?? project.designDna,
            updatedAt: new Date(),
          },
        });

        // Journaliser un message système dans la conversation
        const conv = await tx.aIStudioConversation.findFirst({
          where: { projectId: project.id },
        });
        if (conv) {
          await tx.aIStudioMessage.create({
            data: {
              conversationId: conv.id,
              role: 'system',
              content: `Restauration effectuée avec succès vers la Version ${version.versionNumber} (${version.name || 'Snapshot'}).`,
            },
          });
        }
      },
      { timeout: 30000, maxWait: 15000 },
    );

    return NextResponse.json({
      success: true,
      restoredVersionNumber: version.versionNumber,
      message: `Projet restauré avec succès à l’état de la version ${version.versionNumber}.`,
    });
  });
}
