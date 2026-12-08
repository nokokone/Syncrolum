/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-useless-escape */
/**
 * SYNCROLUM AI STUDIO — Deployment Engine Publisher
 * Gestion des publications immuables, du snapshotting autonome, du rollback et de la dépublication.
 */

import { prisma } from '@/lib/server/prisma';
import { runPreflightCheck } from './preflight-checker';
import type { DeploymentDTO, DeploymentSnapshot, PreflightCheckResult } from './types';

export interface PublishProjectParams {
  projectId: string;
  organizationId: string;
  userId?: string | undefined;
  publicSlug?: string | undefined;
  force?: boolean | undefined;
}

/**
 * Nettoie et normalise un slug public
 */
export function sanitizePublicSlug(slug: string): string {
  return slug
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

/**
 * Garantit un slug public unique dans toute la table des déploiements
 */
export async function ensureUniquePublicSlug(
  baseSlug: string,
  currentDeploymentId?: string,
): Promise<string> {
  const cleanBase = sanitizePublicSlug(baseSlug) || `site-${Date.now().toString(36)}`;
  let candidate = cleanBase;
  let counter = 1;

  while (true) {
    const existing = await prisma.aIStudioDeployment.findUnique({
      where: { publicSlug: candidate },
      select: { id: true },
    });

    if (!existing || (currentDeploymentId && existing.id === currentDeploymentId)) {
      return candidate;
    }

    counter++;
    candidate = `${cleanBase}-${counter}`;
  }
}

/**
 * Publie le projet de manière immuable :
 * 1. Vérification pré-vol (preflight)
 * 2. Création d'un snapshot autonome figé
 * 3. Enregistrement d'une version AIStudioVersion
 * 4. Création d'un déploiement AIStudioDeployment 'LIVE'
 * 5. Archivage du déploiement précédent
 * 6. Mise à jour de l'état du projet en 'PUBLISHED'
 */
export async function publishProject(
  params: PublishProjectParams,
): Promise<{ deployment: DeploymentDTO; preflight: PreflightCheckResult }> {
  const { projectId, organizationId, userId, publicSlug, force } = params;

  // 1. Récupération complète du projet et de ses dépendances
  const project = await prisma.aIStudioProject.findFirst({
    where: { id: projectId, organizationId },
    include: {
      pages: {
        orderBy: { order: 'asc' },
      },
      files: {
        orderBy: { path: 'asc' },
      },
      integrations: {
        where: { enabled: true },
      },
    },
  });

  if (!project) {
    throw new Error('Projet introuvable ou vous ne disposez pas des droits suffisants.');
  }

  // 2. Vérification pré-vol
  const preflight = runPreflightCheck({
    id: project.id,
    name: project.name,
    slug: project.slug,
    type: project.type,
    pages: project.pages.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      path: p.path,
      isHomePage: p.isHomePage,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      layoutTreeJson: p.layoutTreeJson,
      customCss: p.customCss,
    })),
    files: project.files.map((f) => ({
      path: f.path,
      content: f.content,
      fileType: f.fileType,
    })),
    integrations: project.integrations.map((i) => ({
      provider: i.provider,
      isEnabled: i.enabled,
      status: i.status,
    })),
  });

  if (!preflight.ok && !force) {
    const errorDetails = preflight.blockers.map((b) => b.message).join(' | ');
    throw new Error(`Échec des contrôles pré-publication : ${errorDetails}`);
  }

  // 3. Détermination du numéro de version
  const lastDeployment = await prisma.aIStudioDeployment.findFirst({
    where: { projectId },
    orderBy: { versionNumber: 'desc' },
    select: { versionNumber: true },
  });
  const versionNumber = (lastDeployment?.versionNumber ?? 0) + 1;

  // 4. Détermination du publicSlug unique
  const chosenSlug = publicSlug || project.slug;
  const uniquePublicSlug = await ensureUniquePublicSlug(chosenSlug);
  const publicUrl = `/p/${uniquePublicSlug}`;

  // 5. Construction du Snapshot Autonome (sans secrets serveur)
  const bundleSnapshot: DeploymentSnapshot = {
    projectId: project.id,
    projectSlug: project.slug,
    projectName: project.name,
    projectType: project.type,
    designDna: project.designDna,
    pages: project.pages.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      path: p.path || `/${p.slug}`,
      isHomePage: p.isHomePage,
      order: p.order,
      layoutTreeJson: p.layoutTreeJson,
      contentJson: p.contentJson,
      seoTitle: p.seoTitle || undefined,
      seoDescription: p.seoDescription || undefined,
      seoMetaJson: p.seoMetaJson,
      customCss: p.customCss || undefined,
    })),
    files: project.files.map((f) => ({
      path: f.path,
      content: f.content,
      fileType: f.fileType,
      language: f.language || undefined,
    })),
    integrations: project.integrations.map((i) => ({
      provider: i.provider,
      category: i.category,
      name: i.name,
      isEnabled: i.enabled,
      config: i.configJson,
    })),
    createdAt: new Date().toISOString(),
    versionNumber,
  };

  // 6. Sauvegarde de la version immuable
  const version = await prisma.aIStudioVersion.create({
    data: {
      projectId: project.id,
      versionNumber,
      name: `Publication v${versionNumber}`,
      label: `v${versionNumber}`,
      commitMessage: `Déploiement public v${versionNumber} sur ${publicUrl}`,
      snapshotJson: bundleSnapshot as any,
      createdBy: userId || null,
    },
  });

  // 7. Archivage de l'ancien déploiement LIVE
  await prisma.aIStudioDeployment.updateMany({
    where: {
      projectId: project.id,
      status: 'LIVE',
    },
    data: {
      status: 'ROLLED_BACK',
      unpublishedAt: new Date(),
    },
  });

  // 8. Création du nouveau déploiement LIVE
  const deployment = await prisma.aIStudioDeployment.create({
    data: {
      projectId: project.id,
      organizationId,
      versionId: version.id,
      versionNumber,
      environment: 'PRODUCTION',
      status: 'LIVE',
      publicSlug: uniquePublicSlug,
      publicUrl,
      url: publicUrl,
      bundleSnapshotJson: bundleSnapshot as any,
      publishedByUserId: userId || null,
      publishedAt: new Date(),
      deploymentLogs: `Publication réussie de la version v${versionNumber} (${project.pages.length} pages, ${project.files.length} fichiers).`,
      metricsJson: { views: 0, uniqueVisitors: 0, submissions: 0, conversions: 0 } as any,
    },
  });

  // 9. Mise à jour du statut global du projet
  await prisma.aIStudioProject.update({
    where: { id: project.id },
    data: {
      status: 'PUBLISHED',
      isPublished: true,
      publishedUrl: publicUrl,
      publishedAt: new Date(),
    },
  });

  return {
    deployment: {
      id: deployment.id,
      projectId: deployment.projectId,
      versionId: deployment.versionId,
      versionNumber: deployment.versionNumber,
      environment: deployment.environment,
      status: deployment.status as any,
      publicSlug: deployment.publicSlug,
      publicUrl: deployment.publicUrl,
      publishedByUserId: deployment.publishedByUserId,
      publishedAt: deployment.publishedAt.toISOString(),
      unpublishedAt: deployment.unpublishedAt?.toISOString() || null,
      createdAt: deployment.createdAt.toISOString(),
      pageCount: project.pages.length,
      fileCount: project.files.length,
    },
    preflight,
  };
}

/**
 * Restaure (Rollback) un déploiement antérieur en direct
 */
export async function rollbackToDeployment(params: {
  projectId: string;
  organizationId: string;
  deploymentId: string;
  userId?: string | undefined;
}): Promise<DeploymentDTO> {
  const { projectId, organizationId, deploymentId, userId } = params;

  const targetDeployment = await prisma.aIStudioDeployment.findFirst({
    where: { id: deploymentId, projectId, organizationId },
  });

  if (!targetDeployment) {
    throw new Error('Déploiement cible introuvable pour ce projet.');
  }

  // 1. Archiver le déploiement LIVE actuel
  await prisma.aIStudioDeployment.updateMany({
    where: {
      projectId,
      status: 'LIVE',
    },
    data: {
      status: 'ROLLED_BACK',
      unpublishedAt: new Date(),
    },
  });

  // 2. Réactiver le déploiement ciblé en tant que LIVE
  const updatedDeployment = await prisma.aIStudioDeployment.update({
    where: { id: targetDeployment.id },
    data: {
      status: 'LIVE',
      publishedAt: new Date(),
      unpublishedAt: null,
      deploymentLogs: `${targetDeployment.deploymentLogs || ''}\n[${new Date().toISOString()}] Rollback appliqué par l'utilisateur ${userId || 'inconnu'}.`,
    },
  });

  // 3. Mettre à jour le projet
  await prisma.aIStudioProject.update({
    where: { id: projectId },
    data: {
      status: 'PUBLISHED',
      isPublished: true,
      publishedUrl: updatedDeployment.publicUrl,
      publishedAt: new Date(),
    },
  });

  const snapshot = updatedDeployment.bundleSnapshotJson as any;
  const pageCount = Array.isArray(snapshot?.pages) ? snapshot.pages.length : 1;
  const fileCount = Array.isArray(snapshot?.files) ? snapshot.files.length : 1;

  return {
    id: updatedDeployment.id,
    projectId: updatedDeployment.projectId,
    versionId: updatedDeployment.versionId,
    versionNumber: updatedDeployment.versionNumber,
    environment: updatedDeployment.environment,
    status: 'LIVE',
    publicSlug: updatedDeployment.publicSlug,
    publicUrl: updatedDeployment.publicUrl,
    publishedByUserId: updatedDeployment.publishedByUserId,
    publishedAt: updatedDeployment.publishedAt.toISOString(),
    unpublishedAt: null,
    createdAt: updatedDeployment.createdAt.toISOString(),
    pageCount,
    fileCount,
  };
}

/**
 * Retire un projet de la mise en ligne (Dépublication)
 */
export async function unpublishProject(params: {
  projectId: string;
  organizationId: string;
  userId?: string | undefined;
}): Promise<{ success: boolean; message: string }> {
  const { projectId, organizationId } = params;

  // 1. Désactiver les déploiements LIVE
  await prisma.aIStudioDeployment.updateMany({
    where: {
      projectId,
      organizationId,
      status: 'LIVE',
    },
    data: {
      status: 'UNPUBLISHED',
      unpublishedAt: new Date(),
    },
  });

  // 2. Mettre à jour le projet en DRAFT
  await prisma.aIStudioProject.update({
    where: { id: projectId },
    data: {
      status: 'DRAFT',
      isPublished: false,
    },
  });

  return {
    success: true,
    message:
      'Le projet a été retiré de la mise en ligne. Le lien public renvoie désormais un statut 404.',
  };
}

/**
 * Récupère l'historique de tous les déploiements d'un projet
 */
export async function getProjectDeployments(
  projectId: string,
  organizationId: string,
): Promise<{ deployments: DeploymentDTO[]; liveDeployment: DeploymentDTO | null }> {
  const records = await prisma.aIStudioDeployment.findMany({
    where: { projectId, organizationId },
    orderBy: { createdAt: 'desc' },
  });

  const deployments: DeploymentDTO[] = records.map((r) => {
    const snapshot = r.bundleSnapshotJson as any;
    const pageCount = Array.isArray(snapshot?.pages) ? snapshot.pages.length : 1;
    const fileCount = Array.isArray(snapshot?.files) ? snapshot.files.length : 1;

    return {
      id: r.id,
      projectId: r.projectId,
      versionId: r.versionId,
      versionNumber: r.versionNumber,
      environment: r.environment,
      status: r.status as any,
      publicSlug: r.publicSlug,
      publicUrl: r.publicUrl,
      publishedByUserId: r.publishedByUserId,
      publishedAt: r.publishedAt.toISOString(),
      unpublishedAt: r.unpublishedAt?.toISOString() || null,
      createdAt: r.createdAt.toISOString(),
      pageCount,
      fileCount,
    };
  });

  const liveDeployment = deployments.find((d) => d.status === 'LIVE') || null;

  return {
    deployments,
    liveDeployment,
  };
}
