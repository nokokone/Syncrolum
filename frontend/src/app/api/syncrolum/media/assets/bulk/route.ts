export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const bulkActionSchema = z.object({
  action: z.enum(['MOVE', 'TRASH', 'RESTORE', 'DELETE']),
  assetIds: z.array(z.string()).min(1, 'Au moins un élément doit être sélectionné'),
  targetFolderId: z.string().nullable().optional(),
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

  const parsed = bulkActionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const { action, assetIds, targetFolderId } = parsed.data;

  // Filter query to guarantee tenant boundary
  const tenantAssetFilter = {
    id: { in: assetIds },
    organizationId: auth.organizationId,
  };

  if (action === 'MOVE') {
    if (targetFolderId) {
      const folder = await prisma.mediaFolder.findFirst({
        where: { id: targetFolderId, organizationId: auth.organizationId, deletedAt: null },
      });
      if (!folder) {
        return jsonError('TARGET_FOLDER_NOT_FOUND', 404, 'Dossier de destination introuvable');
      }
    }

    const result = await prisma.mediaAsset.updateMany({
      where: tenantAssetFilter,
      data: { folderId: targetFolderId || null },
    });
    return NextResponse.json({ success: true, count: result.count });
  }

  if (action === 'TRASH') {
    const result = await prisma.mediaAsset.updateMany({
      where: tenantAssetFilter,
      data: { deletedAt: new Date() },
    });
    return NextResponse.json({ success: true, count: result.count });
  }

  if (action === 'RESTORE') {
    const result = await prisma.mediaAsset.updateMany({
      where: tenantAssetFilter,
      data: { deletedAt: null },
    });
    return NextResponse.json({ success: true, count: result.count });
  }

  if (action === 'DELETE') {
    const result = await prisma.mediaAsset.deleteMany({
      where: tenantAssetFilter,
    });
    return NextResponse.json({ success: true, count: result.count });
  }

  return jsonError('UNKNOWN_ACTION', 400, 'Action non supportée');
}
