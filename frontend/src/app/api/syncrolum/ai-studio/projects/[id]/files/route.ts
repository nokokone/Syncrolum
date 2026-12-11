// GET, POST /api/syncrolum/ai-studio/projects/[id]/files — Gestion des fichiers du projet
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import {
  validateFilePath,
  validateFileContent,
  detectLanguageFromPath,
  detectFileTypeFromPath,
} from '@/lib/ai-studio/code-editor/file-validator';
import { diagnoseCode } from '@/lib/ai-studio/code-editor/code-diagnostics';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';

const CreateFileSchema = z.object({
  filePath: z.string().trim().min(1).max(200),
  content: z.string().default(''),
  fileType: z.string().optional(),
  language: z.string().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId } = await params;
    const { searchParams } = new URL(req.url);
    const searchQuery = searchParams.get('q')?.trim() || '';

    // Vérifier l'accès multi-tenant au projet
    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable ou accès refusé.', 404);
    }

    // Récupérer les fichiers avec filtre optionnel
    const files = await prisma.aIStudioFile.findMany({
      where: {
        projectId,
        ...(searchQuery
          ? {
              OR: [
                { path: { contains: searchQuery, mode: 'insensitive' } },
                { content: { contains: searchQuery, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { path: 'asc' },
    });

    return NextResponse.json({
      success: true,
      files,
      count: files.length,
    });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable ou accès refusé.', 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = CreateFileSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Données de fichier invalides.', 400);
    }

    // 1. Validation de sécurité du chemin de fichier
    const pathValidation = validateFilePath(parsed.data.filePath);
    if (!pathValidation.valid || !pathValidation.normalizedPath) {
      return jsonError(pathValidation.error || 'Chemin invalide.', 400);
    }

    const normalizedPath = pathValidation.normalizedPath;

    // 2. Validation de la taille et du contenu
    const contentValidation = validateFileContent(parsed.data.content);
    if (!contentValidation.valid) {
      return jsonError(contentValidation.error || 'Contenu invalide.', 400);
    }

    // 3. Vérifier si un fichier avec ce chemin existe déjà
    const existing = await prisma.aIStudioFile.findUnique({
      where: {
        projectId_path: {
          projectId,
          path: normalizedPath,
        },
      },
    });

    if (existing) {
      return jsonError(`Un fichier nommé "${normalizedPath}" existe déjà dans ce projet.`, 409);
    }

    const language =
      parsed.data.language || pathValidation.language || detectLanguageFromPath(normalizedPath);
    const fileType =
      parsed.data.fileType || pathValidation.fileType || detectFileTypeFromPath(normalizedPath);

    const newFile = await prisma.aIStudioFile.create({
      data: {
        projectId,
        organizationId: auth.organizationId,
        path: normalizedPath,
        filePath: normalizedPath,
        language,
        fileType,
        content: parsed.data.content,
        sizeBytes: contentValidation.sizeBytes,
      },
    });

    // Diagnostiquer le nouveau fichier
    const diagnostics = diagnoseCode({ path: normalizedPath, content: parsed.data.content });

    // Snapshot version automatique
    await VersionManager.createVersionSnapshot(projectId, {
      commitMessage: `Création du fichier ${normalizedPath}`,
      label: 'CODE_EDITOR',
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      file: newFile,
      diagnostics,
      message: `Fichier "${normalizedPath}" créé avec succès.`,
    });
  });
}
