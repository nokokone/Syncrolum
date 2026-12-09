/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing Prisma casts + FormData entry unknowns. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import path from 'node:path';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { enforceOrgRateLimit } from '@/lib/server/middleware/rate-limit-by-orgid';
import { storeMediaBuffer } from '@/lib/server/media/storage';
import { incrementUsage } from '@/lib/server/usage';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB max

/**
 * Resolves or recursively creates subfolders for a relative path like "sub/child/file.png".
 */
async function resolveFolderChain(
  orgId: string,
  userId: string,
  baseFolderId: string | null,
  relativePath: string,
): Promise<string | null> {
  const segments = path
    .dirname(relativePath)
    .split(/[\\/]/)
    .filter((s) => s && s !== '.');

  if (segments.length === 0) return baseFolderId;

  let currentParentId = baseFolderId;
  for (const seg of segments) {
    let folder = await prisma.mediaFolder.findFirst({
      where: {
        organizationId: orgId,
        parentId: currentParentId,
        name: seg,
        deletedAt: null,
      },
    });

    if (!folder) {
      folder = await prisma.mediaFolder.create({
        data: {
          organizationId: orgId,
          name: seg,
          parentId: currentParentId,
          createdByUserId: userId,
        },
      });
    }
    currentParentId = folder.id;
  }

  return currentParentId;
}

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  // Fix E-06 : rate-limit per org sur les uploads (coût stockage + bande passante).
  const limited = await enforceOrgRateLimit(auth.organizationId, 'upload');
  if (limited) return limited;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return jsonError('INVALID_FORM_DATA', 400, 'Impossible de lire les données du formulaire');
  }

  const baseFolderId = (formData.get('folderId') as string) || null;

  // Validate baseFolderId belongs to tenant if provided
  if (baseFolderId) {
    const parentFolder = await prisma.mediaFolder.findFirst({
      where: { id: baseFolderId, organizationId: auth.organizationId, deletedAt: null },
    });
    if (!parentFolder) {
      return jsonError('FOLDER_NOT_FOUND', 404, 'Dossier de destination introuvable');
    }
  }

  // Files can be under 'files' or 'file'
  const files: File[] = [];
  const entries = formData.getAll('files').concat(formData.getAll('file'));
  for (const entry of entries) {
    if (entry instanceof File && entry.size > 0) {
      files.push(entry);
    }
  }

  if (files.length === 0) {
    return jsonError('NO_FILES', 400, 'Aucun fichier reçu');
  }

  // Relative paths if uploading a folder
  const relativePaths = formData.getAll('relativePaths').map((v) => String(v));

  const createdAssets: any[] = [];
  const errors: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    const relPath = relativePaths[i] || file.name;

    if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name}: Fichier trop volumineux (max 50 Mo)`);
      continue;
    }

    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const targetFolderId = await resolveFolderChain(
        auth.organizationId,
        auth.userId,
        baseFolderId,
        relPath,
      );

      const stored = await storeMediaBuffer({
        buffer,
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        organizationId: auth.organizationId,
      });

      const asset = await prisma.mediaAsset.create({
        data: {
          organizationId: auth.organizationId,
          folderId: targetFolderId,
          name: stored.name,
          originalName: stored.originalName,
          url: stored.url,
          storageKey: stored.storageKey,
          mimeType: stored.mimeType,
          kind: stored.kind,
          sizeBytes: stored.sizeBytes,
          source: 'UPLOAD',
          createdByUserId: auth.userId,
        },
      });

      createdAssets.push(asset);
    } catch (err: any) {
      errors.push(`${file.name}: ${err?.message || "Échec de l'enregistrement"}`);
    }
  }

  if (createdAssets.length === 0 && errors.length > 0) {
    return jsonError('UPLOAD_FAILED', 400, errors.join(' ; '));
  }

  // V5.5 §F-C1 — fire-and-forget: sum stored bytes across the batch.
  const totalBytes = createdAssets.reduce(
    (acc, a) => acc + (typeof a.sizeBytes === 'number' ? a.sizeBytes : 0),
    0,
  );
  if (totalBytes > 0) {
    void incrementUsage(auth.organizationId, 'upload_bytes', totalBytes);
  }

  return NextResponse.json(
    {
      assets: createdAssets,
      errors: errors.length > 0 ? errors : undefined,
    },
    { status: 201 },
  );
}
