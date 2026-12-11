export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const updateAssetSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  altText: z.string().trim().max(300).nullable().optional(),
  tags: z.array(z.string().trim().max(50)).optional(),
  folderId: z.string().nullable().optional(),
  restore: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
  }

  const parsed = updateAssetSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const existing = await prisma.mediaAsset.findFirst({
    where: { id, organizationId: auth.organizationId },
  });

  if (!existing) {
    return jsonError('NOT_FOUND', 404, 'Média introuvable dans cette organisation');
  }

  if (parsed.data.restore) {
    const updated = await prisma.mediaAsset.update({
      where: { id },
      data: { deletedAt: null },
    });
    return NextResponse.json({ asset: updated });
  }

  if (parsed.data.folderId !== undefined && parsed.data.folderId !== null) {
    const folder = await prisma.mediaFolder.findFirst({
      where: { id: parsed.data.folderId, organizationId: auth.organizationId, deletedAt: null },
    });
    if (!folder) {
      return jsonError('FOLDER_NOT_FOUND', 404, 'Dossier de destination introuvable');
    }
  }

  const dataToUpdate: any = {};
  if (parsed.data.name !== undefined) dataToUpdate.name = parsed.data.name;
  if (parsed.data.altText !== undefined) dataToUpdate.altText = parsed.data.altText;
  if (parsed.data.tags !== undefined) dataToUpdate.tagsJson = parsed.data.tags;
  if (parsed.data.folderId !== undefined) dataToUpdate.folderId = parsed.data.folderId;

  const updated = await prisma.mediaAsset.update({
    where: { id },
    data: dataToUpdate,
  });

  return NextResponse.json({ asset: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  const existing = await prisma.mediaAsset.findFirst({
    where: { id, organizationId: auth.organizationId },
  });

  if (!existing) {
    return jsonError('NOT_FOUND', 404, 'Média introuvable dans cette organisation');
  }

  if (permanent) {
    await prisma.mediaAsset.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, permanent: true });
  }

  const updated = await prisma.mediaAsset.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return NextResponse.json({ success: true, softDeleted: true, asset: updated });
}
