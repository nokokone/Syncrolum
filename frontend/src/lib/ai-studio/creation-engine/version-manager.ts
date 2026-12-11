/**
 * SYNCROLUM AI STUDIO — Version Manager (Couche 2 : Creation Engine)
 * Gestion des instantanés (snapshots), historique des versions et restauration atomique (rollback).
 */

import { prisma } from '@/lib/server/prisma';

export interface CreateSnapshotOptions {
  commitMessage: string;
  label?: string;
  createdBy?: string;
  tx?: any;
}

export interface RestoreSnapshotOptions {
  organizationId: string;
  restoredBy?: string;
}

export class VersionManager {
  /**
   * Crée un nouvel instantané de version pour un projet
   */
  static async createVersionSnapshot(projectId: string, options: CreateSnapshotOptions) {
    const db = options.tx || prisma;

    // Récupérer le projet avec ses pages, fichiers et designDna
    const project = await db.aIStudioProject.findUnique({
      where: { id: projectId },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
      },
    });

    if (!project) {
      throw new Error(`Projet avec l'ID ${projectId} introuvable.`);
    }

    // Calculer le prochain numéro de version
    const lastVersion = await db.aIStudioVersion.findFirst({
      where: { projectId },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });

    const nextVersionNumber = (lastVersion?.versionNumber || 0) + 1;

    const snapshotJson = {
      versionNumber: nextVersionNumber,
      projectId: project.id,
      name: project.name,
      designDna: project.designDnaJson ?? project.designDna ?? {},
      pages: project.pages.map((p: any) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        path: p.path,
        order: p.order,
        isHomePage: p.isHomePage,
        layoutTreeJson: p.layoutTreeJson,
        contentJson: p.contentJson,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        seoMetaJson: p.seoMetaJson,
      })),
      files: project.files.map((f: any) => ({
        id: f.id,
        path: f.path,
        filePath: f.filePath,
        language: f.language,
        content: f.content,
        fileType: f.fileType,
        sizeBytes: f.sizeBytes,
      })),
      timestamp: new Date().toISOString(),
    };

    const newVersion = await db.aIStudioVersion.create({
      data: {
        projectId: project.id,
        versionNumber: nextVersionNumber,
        name: `Version ${nextVersionNumber}`,
        label: options.label || `v${nextVersionNumber}`,
        commitMessage: options.commitMessage || `Génération v${nextVersionNumber}`,
        snapshotJson,
        createdBy: options.createdBy || 'AI Studio',
      },
    });

    return newVersion;
  }

  /**
   * Restaure un projet à une version antérieure et crée un snapshot de traçabilité
   */
  static async restoreVersionSnapshot(
    projectId: string,
    versionId: string,
    options: RestoreSnapshotOptions,
  ) {
    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: options.organizationId },
    });

    if (!project) {
      throw new Error('Projet introuvable ou accès non autorisé.');
    }

    const version = await prisma.aIStudioVersion.findFirst({
      where: { id: versionId, projectId },
    });

    if (!version || !version.snapshotJson) {
      throw new Error('Version cible introuvable ou snapshot corrompu.');
    }

    const snapshot = version.snapshotJson as any;
    const pages = Array.isArray(snapshot?.pages) ? snapshot.pages : [];

    if (pages.length === 0) {
      throw new Error('Impossible de restaurer : aucune page dans l’instantané.');
    }

    // Exécution transactionnelle de la restauration
    const restored = await prisma.$transaction(async (tx) => {
      // 1. Purge des pages et fichiers actuels
      await tx.aIStudioPage.deleteMany({ where: { projectId } });
      await tx.aIStudioFile.deleteMany({ where: { projectId } });

      // 2. Restauration des pages
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        await tx.aIStudioPage.create({
          data: {
            projectId,
            organizationId: options.organizationId,
            title: p.title,
            slug: p.slug || `page-${i}`,
            path: p.path || (i === 0 ? '/' : `/${p.slug || i}`),
            order: p.order ?? i,
            isHomePage: p.isHomePage ?? i === 0,
            layoutTreeJson: p.layoutTreeJson ?? { version: '1.0', nodes: [] },
            contentJson: p.contentJson ?? {},
            seoTitle: p.seoTitle ?? null,
            seoDescription: p.seoDescription ?? null,
            seoMetaJson: p.seoMetaJson ?? {},
          },
        });
      }

      // 3. Restauration des fichiers
      if (Array.isArray(snapshot.files)) {
        for (const f of snapshot.files) {
          await tx.aIStudioFile.create({
            data: {
              projectId,
              organizationId: options.organizationId,
              path: f.path || f.filePath || 'index.html',
              filePath: f.filePath || f.path || 'index.html',
              language: f.language || 'html',
              content: f.content || '',
              fileType: f.fileType || 'html',
              sizeBytes: Buffer.byteLength(f.content || '', 'utf8'),
            },
          });
        }
      }

      // 4. Restauration du Design DNA
      if (snapshot.designDna) {
        await tx.aIStudioProject.update({
          where: { id: projectId },
          data: {
            designDna: snapshot.designDna,
            designDnaJson: snapshot.designDna,
          },
        });
      }

      // 5. Création d'un nouveau snapshot de restauration
      const lastVer = await tx.aIStudioVersion.findFirst({
        where: { projectId },
        orderBy: { versionNumber: 'desc' },
      });
      const newVersionNum = (lastVer?.versionNumber || 0) + 1;

      const rollbackRecord = await tx.aIStudioVersion.create({
        data: {
          projectId,
          versionNumber: newVersionNum,
          name: `Restauration v${version.versionNumber}`,
          label: `v${newVersionNum} (rollback)`,
          commitMessage: `Restauration réussie depuis l'état v${version.versionNumber}`,
          snapshotJson: snapshot,
          createdBy: options.restoredBy || 'AI Studio Rollback',
        },
      });

      // 6. Charger le projet restauré complet
      const updatedProject = await tx.aIStudioProject.findUnique({
        where: { id: projectId },
        include: {
          pages: { orderBy: { order: 'asc' } },
          files: { orderBy: { path: 'asc' } },
          versions: { orderBy: { versionNumber: 'desc' }, take: 10 },
        },
      });

      return {
        restoredVersionNumber: version.versionNumber,
        newVersionNumber: newVersionNum,
        project: updatedProject,
      };
    });

    return {
      success: true,
      ...restored,
    };
  }

  /**
   * Liste les versions d'un projet avec permissions tenant
   */
  static async listProjectVersions(projectId: string, organizationId: string) {
    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true },
    });

    if (!project) {
      throw new Error('Projet introuvable ou accès non autorisé.');
    }

    return prisma.aIStudioVersion.findMany({
      where: { projectId },
      orderBy: { versionNumber: 'desc' },
      select: {
        id: true,
        versionNumber: true,
        name: true,
        label: true,
        commitMessage: true,
        createdBy: true,
        createdAt: true,
      },
    });
  }
}
