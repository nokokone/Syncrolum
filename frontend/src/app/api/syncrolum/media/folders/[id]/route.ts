export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const updateFolderSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  parentId: z.string().nullable().optional(),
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

  const parsed = updateFolderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const existing = await prisma.mediaFolder.findFirst({
    where: { id, organizationId: auth.organizationId },
  });

  if (!existing) {
    return jsonError('NOT_FOUND', 404, 'Dossier introuvable dans cette organisation');
  }

  // Restore action
  if (parsed.data.restore) {
    const updated = await prisma.mediaFolder.update({
      where: { id },
      data: { deletedAt: null },
    });
    // Also restore all assets directly under this folder
    await prisma.mediaAsset.updateMany({
      where: { folderId: id, organizationId: auth.organizationId },
      data: { deletedAt: null },
    });
    return NextResponse.json({ folder: updated });
  }

  // Move action: prevent moving folder into itself or its own subfolder
  if (parsed.data.parentId !== undefined) {
    const targetParentId = parsed.data.parentId;
    if (targetParentId === id) {
      return jsonError('INVALID_MOVE', 400, 'Un dossier ne peut pas être son propre parent');
    }
    if (targetParentId) {
      const targetParent = await prisma.mediaFolder.findFirst({
        where: { id: targetParentId, organizationId: auth.organizationId },
      });
      if (!targetParent) {
        return jsonError('PARENT_NOT_FOUND', 404, 'Dossier cible introuvable');
      }
    }
  }

  const updated = await prisma.mediaFolder.update({
    where: { id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.parentId !== undefined ? { parentId: parsed.data.parentId } : {}),
    },
  });

  return NextResponse.json({ folder: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  const existing = await prisma.mediaFolder.findFirst({
    where: { id, organizationId: auth.organizationId },
  });

  if (!existing) {
    return jsonError('NOT_FOUND', 404, 'Dossier introuvable dans cette organisation');
  }

  if (permanent) {
    // Hard delete: delete assets and folder
    await prisma.mediaAsset.deleteMany({
      where: { folderId: id, organizationId: auth.organizationId },
    });
    await prisma.mediaFolder.delete({
      where: { id },
    });
    return NextResponse.json({ success: true, permanent: true });
  }

  // Soft delete: set deletedAt
  const now = new Date();
  await prisma.mediaFolder.update({
    where: { id },
    data: { deletedAt: now },
  });
  await prisma.mediaAsset.updateMany({
    where: { folderId: id, organizationId: auth.organizationId },
    data: { deletedAt: now },
  });

  return NextResponse.json({ success: true, softDeleted: true });
}
