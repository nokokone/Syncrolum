import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockFolderFindMany = vi.fn();
const mockFolderFindFirst = vi.fn();
const mockFolderCreate = vi.fn();
const mockFolderUpdate = vi.fn();
const mockFolderDelete = vi.fn();

const mockAssetFindMany = vi.fn();
const mockAssetFindFirst = vi.fn();
const mockAssetCreate = vi.fn();
const mockAssetUpdate = vi.fn();
const mockAssetUpdateMany = vi.fn();
const mockAssetDelete = vi.fn();
const mockAssetDeleteMany = vi.fn();
const mockAssetAggregate = vi.fn();

const mockConnectionFindMany = vi.fn();
const mockConnectionUpsert = vi.fn();
const mockConnectionUpdateMany = vi.fn();

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    mediaFolder: {
      findMany: (...args: unknown[]) => mockFolderFindMany(...args),
      findFirst: (...args: unknown[]) => mockFolderFindFirst(...args),
      create: (...args: unknown[]) => mockFolderCreate(...args),
      update: (...args: unknown[]) => mockFolderUpdate(...args),
      delete: (...args: unknown[]) => mockFolderDelete(...args),
    },
    mediaAsset: {
      findMany: (...args: unknown[]) => mockAssetFindMany(...args),
      findFirst: (...args: unknown[]) => mockAssetFindFirst(...args),
      create: (...args: unknown[]) => mockAssetCreate(...args),
      update: (...args: unknown[]) => mockAssetUpdate(...args),
      updateMany: (...args: unknown[]) => mockAssetUpdateMany(...args),
      delete: (...args: unknown[]) => mockAssetDelete(...args),
      deleteMany: (...args: unknown[]) => mockAssetDeleteMany(...args),
      aggregate: (...args: unknown[]) => mockAssetAggregate(...args),
    },
    mediaExternalConnection: {
      findMany: (...args: unknown[]) => mockConnectionFindMany(...args),
      upsert: (...args: unknown[]) => mockConnectionUpsert(...args),
      updateMany: (...args: unknown[]) => mockConnectionUpdateMany(...args),
    },
  },
}));

import { GET as getMedia } from '../route';
import { POST as createFolder } from '../folders/route';
import { PATCH as updateFolder, DELETE as deleteFolder } from '../folders/[id]/route';
import { PATCH as updateAsset, DELETE as deleteAsset } from '../assets/[id]/route';
import { POST as bulkAssetAction } from '../assets/bulk/route';
import { POST as uploadFromUrl } from '../upload-from-url/route';
import { assertSafeMediaUrl, isPrivateIp, SsrfError } from '@/lib/server/media/ssrf';

describe('Syncrolum Media Module (Media Storage V2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user_owner_1',
      organizationId: 'org_alpha_1',
    });
  });

  describe('1. Anti-SSRF Validation Engine', () => {
    it('detects private IPv4 and IPv6 addresses correctly', () => {
      expect(isPrivateIp('127.0.0.1')).toBe(true);
      expect(isPrivateIp('10.0.0.1')).toBe(true);
      expect(isPrivateIp('172.16.0.5')).toBe(true);
      expect(isPrivateIp('192.168.1.1')).toBe(true);
      expect(isPrivateIp('169.254.169.254')).toBe(true);
      expect(isPrivateIp('::1')).toBe(true);
      expect(isPrivateIp('fc00::1')).toBe(true);
      expect(isPrivateIp('fe80::1')).toBe(true);

      expect(isPrivateIp('8.8.8.8')).toBe(false);
      expect(isPrivateIp('1.1.1.1')).toBe(false);
    });

    it('rejects disallowed schemes like ftp, file, and javascript', async () => {
      await expect(assertSafeMediaUrl('ftp://example.com/photo.jpg')).rejects.toThrow(SsrfError);
      await expect(assertSafeMediaUrl('file:///etc/passwd')).rejects.toThrow(SsrfError);
      await expect(assertSafeMediaUrl('javascript:alert(1)')).rejects.toThrow(SsrfError);
    });

    it('blocks loopback and cloud metadata endpoints', async () => {
      await expect(assertSafeMediaUrl('http://localhost:3000/api')).rejects.toThrow(SsrfError);
      await expect(assertSafeMediaUrl('http://127.0.0.1:8080/image.png')).rejects.toThrow(
        SsrfError,
      );
      await expect(assertSafeMediaUrl('http://169.254.169.254/latest/meta-data/')).rejects.toThrow(
        SsrfError,
      );
      await expect(assertSafeMediaUrl('http://10.0.0.1/doc.pdf')).rejects.toThrow(SsrfError);
      await expect(assertSafeMediaUrl('http://192.168.0.100/private.png')).rejects.toThrow(
        SsrfError,
      );
    });

    it('upload-from-url route blocks SSRF attacks with 403 SSRF_BLOCKED', async () => {
      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/upload-from-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'http://169.254.169.254/secret',
          action: 'IMPORT',
        }),
      });

      const res = await uploadFromUrl(req);
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.error).toBe('SSRF_BLOCKED');
    });
  });

  describe('2. MediaFolder CRUD & Multi-Tenant Isolation', () => {
    it('creates a folder scoped strictly to current organization', async () => {
      mockFolderCreate.mockResolvedValueOnce({
        id: 'folder_1',
        name: 'Campagnes 2026',
        organizationId: 'org_alpha_1',
        parentId: null,
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Campagnes 2026' }),
      });

      const res = await createFolder(req);
      expect(res.status).toBe(201);
      expect(mockFolderCreate).toHaveBeenCalledWith({
        data: {
          organizationId: 'org_alpha_1',
          name: 'Campagnes 2026',
          parentId: null,
          createdByUserId: 'user_owner_1',
        },
      });
    });

    it('prevents cross-tenant folder modification (404 when not owned by tenant)', async () => {
      mockFolderFindFirst.mockResolvedValueOnce(null);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/media/folders/folder_alien',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Nouveau nom' }),
        },
      );

      const res = await updateFolder(req, { params: Promise.resolve({ id: 'folder_alien' }) });
      expect(res.status).toBe(404);
      expect(mockFolderFindFirst).toHaveBeenCalledWith({
        where: { id: 'folder_alien', organizationId: 'org_alpha_1' },
      });
    });

    it('prevents setting a folder as its own parent', async () => {
      mockFolderFindFirst.mockResolvedValueOnce({
        id: 'folder_self',
        organizationId: 'org_alpha_1',
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/folders/folder_self', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: 'folder_self' }),
      });

      const res = await updateFolder(req, { params: Promise.resolve({ id: 'folder_self' }) });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toBe('INVALID_MOVE');
    });

    it('soft deletes folder and cascading child assets on delete without permanent flag', async () => {
      mockFolderFindFirst.mockResolvedValueOnce({
        id: 'folder_del',
        organizationId: 'org_alpha_1',
      });
      mockFolderUpdate.mockResolvedValueOnce({});
      mockAssetUpdateMany.mockResolvedValueOnce({ count: 4 });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/folders/folder_del', {
        method: 'DELETE',
      });

      const res = await deleteFolder(req, { params: Promise.resolve({ id: 'folder_del' }) });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.softDeleted).toBe(true);
      expect(mockFolderUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'folder_del' },
          data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }),
      );
    });
  });

  describe('3. MediaAsset Management & Isolation', () => {
    it('lists folders, assets, breadcrumbs, and stats for the organization', async () => {
      mockFolderFindMany.mockResolvedValueOnce([
        {
          id: 'f1',
          name: 'Visuels',
          parentId: null,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { assets: 2, children: 0 },
        },
      ]);
      mockAssetFindMany.mockResolvedValueOnce([
        {
          id: 'a1',
          name: 'logo_syncrolum',
          originalName: 'logo_syncrolum.png',
          url: '/uploads/media/org_alpha_1/logo.png',
          mimeType: 'image/png',
          kind: 'IMAGE',
          sizeBytes: 15420,
          width: 512,
          height: 512,
          source: 'UPLOAD',
          altText: 'Logo officiel',
          tagsJson: ['brand'],
          folderId: null,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      mockAssetAggregate.mockResolvedValueOnce({
        _sum: { sizeBytes: 15420 },
        _count: 1,
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media?folderId=');
      const res = await getMedia(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.folders).toHaveLength(1);
      expect(json.assets).toHaveLength(1);
      expect(json.stats.usedBytes).toBe(15420);
      expect(json.stats.totalAssets).toBe(1);
    });

    it('rejects cross-tenant asset update (404)', async () => {
      mockAssetFindFirst.mockResolvedValueOnce(null);

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/assets/alien_asset', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacked Name' }),
      });

      const res = await updateAsset(req, { params: Promise.resolve({ id: 'alien_asset' }) });
      expect(res.status).toBe(404);
      expect(mockAssetFindFirst).toHaveBeenCalledWith({
        where: { id: 'alien_asset', organizationId: 'org_alpha_1' },
      });
    });

    it('executes bulk trash action strictly scoped to tenant organization', async () => {
      mockAssetUpdateMany.mockResolvedValueOnce({ count: 3 });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/assets/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'TRASH',
          assetIds: ['a1', 'a2', 'a3'],
        }),
      });

      const res = await bulkAssetAction(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.count).toBe(3);
      expect(mockAssetUpdateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ['a1', 'a2', 'a3'] },
          organizationId: 'org_alpha_1',
        },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      });
    });

    it('executes bulk delete permanently on trash items', async () => {
      mockAssetDeleteMany.mockResolvedValueOnce({ count: 2 });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/media/assets/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'DELETE',
          assetIds: ['a1', 'a2'],
        }),
      });

      const res = await bulkAssetAction(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.count).toBe(2);
      expect(mockAssetDeleteMany).toHaveBeenCalledWith({
        where: {
          id: { in: ['a1', 'a2'] },
          organizationId: 'org_alpha_1',
        },
      });
    });
  });
});
