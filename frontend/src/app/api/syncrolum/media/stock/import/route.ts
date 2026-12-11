export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { assertSafeMediaUrl } from '@/lib/server/media/ssrf';
import { storeMediaBuffer } from '@/lib/server/media/storage';

const importStockSchema = z.object({
  url: z.string().trim().url('URL de l’image requise'),
  title: z.string().trim().min(1).max(100),
  folderId: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
  }

  const parsed = importStockSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const { url, title, folderId } = parsed.data;

  // SSRF check
  try {
    await assertSafeMediaUrl(url);
  } catch (err: any) {
    return jsonError('SSRF_BLOCKED', 403, err.message || 'URL non autorisée');
  }

  // Check folder
  if (folderId) {
    const folder = await prisma.mediaFolder.findFirst({
      where: { id: folderId, organizationId: auth.organizationId, deletedAt: null },
    });
    if (!folder) {
      return jsonError('FOLDER_NOT_FOUND', 404, 'Dossier introuvable');
    }
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SyncrolumMediaStudio/2.0',
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return jsonError('FETCH_FAILED', 400, 'Impossible de récupérer l’image de la banque');
    }

    const mimeType = res.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await res.arrayBuffer());

    const filename = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.jpg`;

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
        name: title,
        originalName: stored.originalName,
        url: stored.url,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        kind: stored.kind,
        sizeBytes: stored.sizeBytes,
        source: 'STOCK',
        altText: title,
        tagsJson: ['banque_images', 'stock'],
        createdByUserId: auth.userId,
      },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err: any) {
    return jsonError('IMPORT_ERROR', 500, err?.message || 'Erreur lors de l’importation');
  }
}
