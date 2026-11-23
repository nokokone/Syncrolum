// POST /api/syncrolum/ai-studio/projects/[id]/publish — Publish & Deploy project
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: true,
      },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    if (project.pages.length === 0) {
      return jsonError('Le projet doit comporter au moins une page pour être publié.', 400);
    }

    // 1. Snapshot de version pour rollback ultérieur
    const currentVersionsCount = await prisma.aIStudioVersion.count({
      where: { projectId: project.id },
    });

    const versionNumber = currentVersionsCount + 1;
    const snapshotJson = {
      pages: project.pages,
      files: project.files,
      designDna: project.designDna,
      publishedAt: new Date().toISOString(),
    };

    const publishedUrl = `/ai/${project.slug}`;

    // 2. Transaction Atomique : Création de la version, du déploiement et mise à jour du projet
    const [version, deployment, updatedProject] = await prisma.$transaction([
      prisma.aIStudioVersion.create({
        data: {
          projectId: project.id,
          versionNumber,
          name: `Version ${versionNumber} - Publication`,
          snapshotJson: snapshotJson as any,
          commitMessage: `Déploiement en production v${versionNumber}`,
          createdBy: auth.userId,
        },
      }),
      prisma.aIStudioDeployment.create({
        data: {
          projectId: project.id,
          organizationId: auth.organizationId,
          versionNumber,
          publicSlug: `${project.slug}-${Date.now().toString(36)}`,
          publicUrl: publishedUrl,
          bundleSnapshotJson: snapshotJson as any,
          environment: 'PRODUCTION',
          url: publishedUrl,
          status: 'LIVE',
          deployedAt: new Date(),
          publishedAt: new Date(),
          deploymentLogs: `Déploiement réussi. ${project.pages.length} pages et ${project.files.length} fichiers compilés.`,
          metricsJson: { views: 0, uniqueVisitors: 0, submissions: 0, conversions: 0 },
        },
      }),
      prisma.aIStudioProject.update({
        where: { id: project.id },
        data: {
          isPublished: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          publishedUrl,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      publishedUrl,
      versionNumber: version.versionNumber,
      deploymentId: deployment.id,
      project: updatedProject,
    });
  });
}
