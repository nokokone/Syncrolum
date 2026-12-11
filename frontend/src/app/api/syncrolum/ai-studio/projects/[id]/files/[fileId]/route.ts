// PATCH, DELETE /api/syncrolum/ai-studio/projects/[id]/files/[fileId] — Mise à jour ou suppression de fichier
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';
import {
  validateFilePath,
  validateFileContent,
  detectLanguageFromPath,
  detectFileTypeFromPath,
  isProtectedProjectFile,
} from '@/lib/ai-studio/code-editor/file-validator';
import { diagnoseCode } from '@/lib/ai-studio/code-editor/code-diagnostics';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';

const UpdateFileSchema = z.object({
  content: z.string().optional(),
  filePath: z.string().trim().min(1).max(200).optional(),
  createSnapshot: z.boolean().optional(),
  commitMessage: z.string().trim().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; fileId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId, fileId } = await params;

    // Vérifier l'accès multi-tenant au projet et au fichier
    const existingFile = await prisma.aIStudioFile.findFirst({
      where: {
        id: fileId,
        projectId,
        project: { organizationId: auth.organizationId },
      },
      include: {
        project: { select: { id: true, files: { select: { path: true } } } },
      },
    });

    if (!existingFile) {
      return jsonError('Fichier introuvable ou accès refusé.', 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateFileSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Données de mise à jour invalides.', 400);
    }

    let nextPath = existingFile.path;
    let nextContent = existingFile.content;
    let nextLanguage = existingFile.language;
    let nextFileType = existingFile.fileType;
    let sizeBytes = existingFile.sizeBytes;

    // 1. Renommage de chemin si fourni
    if (parsed.data.filePath && parsed.data.filePath !== existingFile.path) {
      if (isProtectedProjectFile(existingFile.path)) {
        return jsonError('Le fichier principal "index.html" ne peut pas être renommé.', 400);
      }

      const pathValidation = validateFilePath(parsed.data.filePath);
      if (!pathValidation.valid || !pathValidation.normalizedPath) {
        return jsonError(pathValidation.error || 'Chemin invalide.', 400);
      }

      nextPath = pathValidation.normalizedPath;
      nextLanguage = pathValidation.language || detectLanguageFromPath(nextPath);
      nextFileType = pathValidation.fileType || detectFileTypeFromPath(nextPath);

      // Vérifier l'unicité du nouveau nom
      const duplicate = await prisma.aIStudioFile.findUnique({
        where: {
          projectId_path: {
            projectId,
            path: nextPath,
          },
        },
      });

      if (duplicate && duplicate.id !== fileId) {
        return jsonError(`Un fichier nommé "${nextPath}" existe déjà dans ce projet.`, 409);
      }
    }

    // 2. Mise à jour du contenu si fourni
    if (parsed.data.content !== undefined) {
      const contentValidation = validateFileContent(parsed.data.content);
      if (!contentValidation.valid) {
        return jsonError(contentValidation.error || 'Contenu invalide.', 400);
      }
      nextContent = parsed.data.content;
      sizeBytes = contentValidation.sizeBytes;
    }

    // Sauvegarde en base
    const updatedFile = await prisma.aIStudioFile.update({
      where: { id: fileId },
      data: {
        path: nextPath,
        filePath: nextPath,
        content: nextContent,
        language: nextLanguage,
        fileType: nextFileType,
        sizeBytes,
      },
    });

    // 3. Diagnostics statiques
    const allFiles = existingFile.project.files.map((f) => ({
      path: f.path === existingFile.path ? nextPath : f.path,
    }));
    const diagnostics = diagnoseCode({ path: nextPath, content: nextContent }, allFiles);

    // 4. Snapshot optionnel
    if (parsed.data.createSnapshot) {
      const commitMsg = parsed.data.commitMessage || `Mise à jour du fichier ${nextPath}`;
      await VersionManager.createVersionSnapshot(projectId, {
        commitMessage: commitMsg,
        label: 'CODE_EDITOR',
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      file: updatedFile,
      diagnostics,
      message: 'Fichier sauvegardé avec succès.',
    });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; fileId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId, fileId } = await params;

    const existingFile = await prisma.aIStudioFile.findFirst({
      where: {
        id: fileId,
        projectId,
        project: { organizationId: auth.organizationId },
      },
    });

    if (!existingFile) {
      return jsonError('Fichier introuvable ou accès refusé.', 404);
    }

    // Protection des fichiers système essentiels
    if (isProtectedProjectFile(existingFile.path)) {
      return jsonError('Impossible de supprimer le fichier système principal "index.html".', 400);
    }

    await prisma.aIStudioFile.delete({
      where: { id: fileId },
    });

    // Créer un snapshot de suppression
    await VersionManager.createVersionSnapshot(projectId, {
      commitMessage: `Suppression du fichier ${existingFile.path}`,
      label: 'CODE_EDITOR',
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: `Fichier "${existingFile.path}" supprimé avec succès.`,
    });
  });
}
