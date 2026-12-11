export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import path from 'node:path';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { assertSafeMediaUrl, SsrfError } from '@/lib/server/media/ssrf';
import { storeMediaBuffer } from '@/lib/server/media/storage';

const MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024; // 50MB

const urlActionSchema = z.object({
  url: z.string().trim().url('URL invalide'),
  action: z.enum(['PREVIEW', 'IMPORT']).default('IMPORT'),
  name: z.string().trim().max(100).optional(),
  folderId: z.string().nullable().optional(),
});

function guessFilenameFromUrl(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    const base = path.basename(u.pathname);
    if (base && base.includes('.')) return decodeURIComponent(base);
  } catch {
    /* fallback */
  }
  return `import_${Date.now()}`;
}

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
  }

  const parsed = urlActionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const { url, action, name: customName, folderId } = parsed.data;

  // 1. Bank-grade Anti-SSRF check
  try {
    await assertSafeMediaUrl(url);
  } catch (err: any) {
    return jsonError(
      'SSRF_BLOCKED',
      403,
      err.message || 'URL interdite pour des raisons de sécurité',
    );
  }

  // 2. Validate folderId if specified
  if (folderId) {
    const targetFolder = await prisma.mediaFolder.findFirst({
      where: { id: folderId, organizationId: auth.organizationId, deletedAt: null },
    });
    if (!targetFolder) {
      return jsonError('FOLDER_NOT_FOUND', 404, 'Dossier introuvable');
    }
  }

  // Action: PREVIEW
  if (action === 'PREVIEW') {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const headRes = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
        headers: {
          'User-Agent': 'SyncrolumMediaBot/2.0',
        },
      });
      clearTimeout(timeoutId);

      const mimeType = headRes.headers.get('content-type') || 'application/octet-stream';
      const contentLength = Number.parseInt(headRes.headers.get('content-length') || '0', 10);
      const suggestedName = guessFilenameFromUrl(url);

      return NextResponse.json({
        preview: {
          url,
          mimeType,
          sizeBytes: Number.isNaN(contentLength) ? 0 : contentLength,
          suggestedName,
        },
      });
    } catch {
      // If HEAD is blocked or fails, return preview with guessed name
      return NextResponse.json({
        preview: {
          url,
          mimeType: 'image/jpeg',
          sizeBytes: 0,
          suggestedName: guessFilenameFromUrl(url),
        },
      });
    }
  }

  // Action: IMPORT
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SyncrolumMediaBot/2.0',
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return jsonError(
        'DOWNLOAD_FAILED',
        400,
        `Échec du téléchargement (${res.status} ${res.statusText})`,
      );
    }

    const mimeType = res.headers.get('content-type') || 'application/octet-stream';
    const buffer = Buffer.from(await res.arrayBuffer());

    if (buffer.length > MAX_DOWNLOAD_BYTES) {
      return jsonError(
        'FILE_TOO_LARGE',
        413,
        'Le fichier distant dépasse la limite autorisée de 50 Mo',
      );
    }

    const filename = customName || guessFilenameFromUrl(url);

    const stored = await storeMediaBuffer({
      buffer,
      filename,
      mimeType,
      organizationId: auth.organizationId,
    });

    const asset = await prisma.mediaAsset.create({
      data: {
        organizationId: auth.organizationId,
        folderId: folderId || null,
        name: customName || stored.name,
        originalName: stored.originalName,
        url: stored.url,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        kind: stored.kind,
        sizeBytes: stored.sizeBytes,
        source: 'URL_IMPORT',
        createdByUserId: auth.userId,
      },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err: any) {
    if (err instanceof SsrfError) {
      return jsonError('SSRF_BLOCKED', 403, err.message);
    }
    return jsonError(
      'IMPORT_ERROR',
      400,
      err?.message || 'Erreur lors de l’importation depuis l’URL',
    );
  }
}
