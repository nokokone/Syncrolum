// PATCH, DELETE /api/syncrolum/ai-studio/projects/[id]/pages/[pageId] — Gestion unitaire d'une page
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';

const UpdatePageSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  path: z.string().trim().min(1).max(100).optional(),
  order: z.number().optional(),
  isHomePage: z.boolean().optional(),
  contentJson: z.record(z.string(), z.any()).optional(),
  layoutTreeJson: z.record(z.string(), z.any()).optional(),
  seoMetaJson: z.record(z.string(), z.any()).optional(),
  seoTitle: z.string().trim().optional(),
  seoDescription: z.string().trim().optional(),
  createSnapshot: z.boolean().optional(),
  snapshotMessage: z.string().trim().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id, pageId } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdatePageSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Données de mise à jour invalides.', 400);
    }

    // 1. Vérifier l'appartenance du projet
    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    const targetPage = await prisma.aIStudioPage.findFirst({
      where: { id: pageId, projectId: project.id },
    });

    if (!targetPage) {
      return jsonError('Page introuvable pour ce projet.', 404);
    }

    const {
      title,
      path,
      order,
      isHomePage,
      contentJson,
      layoutTreeJson,
      seoMetaJson,
      seoTitle,
      seoDescription,
      createSnapshot,
      snapshotMessage,
    } = parsed.data;

    const updatedPage = await prisma.aIStudioPage.update({
      where: { id: targetPage.id },
      data: {
        ...(title ? { title } : {}),
        ...(path ? { path } : {}),
        ...(order !== undefined ? { order } : {}),
        ...(isHomePage !== undefined ? { isHomePage } : {}),
        ...(contentJson ? { contentJson: contentJson as any } : {}),
        ...(layoutTreeJson ? { layoutTreeJson: layoutTreeJson as any } : {}),
        ...(seoMetaJson ? { seoMetaJson: seoMetaJson as any } : {}),
        ...(seoTitle !== undefined ? { seoTitle } : {}),
        ...(seoDescription !== undefined ? { seoDescription } : {}),
      },
    });

    // Mettre à jour l'horodatage du projet
    await prisma.aIStudioProject.update({
      where: { id: project.id },
      data: { updatedAt: new Date() },
    });

    // Snapshot explicite si demandé
    if (createSnapshot) {
      await VersionManager.createVersionSnapshot(project.id, {
        commitMessage: snapshotMessage || `Mise à jour de la page ${updatedPage.title}`,
        createdBy: 'Visual Builder',
      });
    }

    const updatedProject = await prisma.aIStudioProject.findUnique({
      where: { id: project.id },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
        versions: { orderBy: { versionNumber: 'desc' }, take: 10 },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Page mise à jour avec succès.',
      page: updatedPage,
      project: updatedProject,
    });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id, pageId } = await params;

    // 1. Vérifier l'appartenance du projet
    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { pages: { orderBy: { order: 'asc' } } },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    // Protection impérative : Interdiction de supprimer la dernière page
    if (project.pages.length <= 1) {
      return jsonError('Impossible de supprimer la seule et unique page du projet.', 400);
    }

    const targetPage = project.pages.find((p) => p.id === pageId);
    if (!targetPage) {
      return jsonError('Page introuvable.', 404);
    }

    // Si la page à supprimer était la page d'accueil, désigner une autre page comme accueil
    if (targetPage.isHomePage) {
      const anotherPage = project.pages.find((p) => p.id !== pageId);
      if (anotherPage) {
        await prisma.aIStudioPage.update({
          where: { id: anotherPage.id },
          data: { isHomePage: true, path: '/' },
        });
      }
    }

    // Supprimer la page
    await prisma.aIStudioPage.delete({ where: { id: targetPage.id } });

    // Snapshot version de traçabilité
    await VersionManager.createVersionSnapshot(project.id, {
      commitMessage: `Suppression de la page « ${targetPage.title} »`,
      createdBy: 'Visual Builder',
    });

    const updatedProject = await prisma.aIStudioProject.findUnique({
      where: { id: project.id },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
        versions: { orderBy: { versionNumber: 'desc' }, take: 10 },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Page « ${targetPage.title} » supprimée avec succès.`,
      project: updatedProject,
    });
  });
}
