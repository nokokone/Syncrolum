export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId') || null;
  const scope = (searchParams.get('scope') || 'MY_MEDIA').toUpperCase(); // MY_MEDIA | TRASH
  const kind = (searchParams.get('kind') || 'ALL').toUpperCase(); // ALL | IMAGE | VIDEO | AUDIO | DOCUMENT
  const q = (searchParams.get('q') || '').trim();
  const sort = (searchParams.get('sort') || 'NEWEST').toUpperCase(); // NEWEST | OLDEST | NAME_ASC | NAME_DESC | SIZE_DESC

  const isTrash = scope === 'TRASH';

  // Order criteria
  let orderBy: any = { createdAt: 'desc' };
  if (sort === 'OLDEST') orderBy = { createdAt: 'asc' };
  else if (sort === 'NAME_ASC') orderBy = { name: 'asc' };
  else if (sort === 'NAME_DESC') orderBy = { name: 'desc' };
  else if (sort === 'SIZE_DESC') orderBy = { sizeBytes: 'desc' };

  // 1. Fetch folders
  let folders: any[] = [];
  if (!isTrash && !q) {
    // Inside a specific folder or root
    folders = await prisma.mediaFolder.findMany({
      where: {
        organizationId: auth.organizationId,
        parentId: folderId,
        deletedAt: null,
      },
      include: {
        _count: {
          select: {
            assets: { where: { deletedAt: null } },
            children: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  } else if (!isTrash && q) {
    // Search across all folders in tenant
    folders = await prisma.mediaFolder.findMany({
      where: {
        organizationId: auth.organizationId,
        deletedAt: null,
        name: { contains: q, mode: 'insensitive' },
      },
      include: {
        _count: {
          select: {
            assets: { where: { deletedAt: null } },
            children: { where: { deletedAt: null } },
          },
        },
      },
      take: 50,
      orderBy: { name: 'asc' },
    });
  } else if (isTrash) {
    // Folders in trash
    folders = await prisma.mediaFolder.findMany({
      where: {
        organizationId: auth.organizationId,
        deletedAt: { not: null },
      },
      include: {
        _count: {
          select: {
            assets: true,
            children: true,
          },
        },
      },
      orderBy: { deletedAt: 'desc' },
    });
  }

  // 2. Fetch assets
  const assetWhere: any = {
    organizationId: auth.organizationId,
    deletedAt: isTrash ? { not: null } : null,
  };

  if (!isTrash && !q) {
    assetWhere.folderId = folderId;
  }

  if (kind !== 'ALL') {
    assetWhere.kind = kind;
  }

  if (q) {
    assetWhere.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { originalName: { contains: q, mode: 'insensitive' } },
      { altText: { contains: q, mode: 'insensitive' } },
    ];
  }

  const assets = await prisma.mediaAsset.findMany({
    where: assetWhere,
    orderBy,
    take: 300,
  });

  // 3. Compute breadcrumbs
  const breadcrumbs: Array<{ id: string; name: string }> = [];
  let currentFolderDetails: any = null;

  if (folderId && !isTrash) {
    let currId: string | null = folderId;
    let safetyCounter = 0;
    while (currId && safetyCounter < 15) {
      safetyCounter++;
      const folderLookup: { id: string; name: string; parentId: string | null } | null =
        await prisma.mediaFolder.findFirst({
          where: { id: currId, organizationId: auth.organizationId },
          select: { id: true, name: true, parentId: true },
        });
      if (!folderLookup) break;
      if (currId === folderId) {
        currentFolderDetails = folderLookup;
      }
      breadcrumbs.unshift({ id: folderLookup.id, name: folderLookup.name });
      currId = folderLookup.parentId;
    }
  }

  // 4. Overall tenant stats (active non-deleted assets)
  const statsAggregate = await prisma.mediaAsset.aggregate({
    where: {
      organizationId: auth.organizationId,
      deletedAt: null,
    },
    _sum: { sizeBytes: true },
    _count: true,
  });

  return NextResponse.json({
    folders: folders.map((f) => ({
      id: f.id,
      name: f.name,
      parentId: f.parentId,
      itemCount: (f._count?.assets ?? 0) + (f._count?.children ?? 0),
      deletedAt: f.deletedAt,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
    })),
    assets: assets.map((a) => ({
      id: a.id,
      name: a.name,
      originalName: a.originalName,
      url: a.url,
      mimeType: a.mimeType,
      kind: a.kind,
      sizeBytes: a.sizeBytes,
      width: a.width,
      height: a.height,
      source: a.source,
      altText: a.altText,
      tags: Array.isArray(a.tagsJson) ? a.tagsJson : [],
      folderId: a.folderId,
      deletedAt: a.deletedAt,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    })),
    breadcrumbs,
    currentFolder: currentFolderDetails,
    stats: {
      usedBytes: statsAggregate._sum.sizeBytes ?? 0,
      totalAssets: statsAggregate._count ?? 0,
    },
  });
}
