export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const createFolderSchema = z.object({
  name: z.string().trim().min(1, 'Le nom du dossier est requis').max(100),
  parentId: z.string().nullable().optional(),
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

  const parsed = createFolderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const { name, parentId } = parsed.data;

  // If parentId is specified, verify it belongs to this organization
  if (parentId) {
    const parentFolder = await prisma.mediaFolder.findFirst({
      where: { id: parentId, organizationId: auth.organizationId, deletedAt: null },
    });
    if (!parentFolder) {
      return jsonError(
        'PARENT_NOT_FOUND',
        404,
        'Dossier parent introuvable dans cette organisation',
      );
    }
  }

  const folder = await prisma.mediaFolder.create({
    data: {
      organizationId: auth.organizationId,
      name,
      parentId: parentId || null,
      createdByUserId: auth.userId,
    },
  });

  return NextResponse.json({ folder }, { status: 201 });
}
