export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { log } from '@/lib/server/observability/log';
import { QuotaGuard } from '@/lib/syncrolum/ai/pricing-and-quotas';

const CreateFolderSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;

    try {
      const folders = await prisma.knowledgeFolder.findMany({
        where: { organizationId: resolved.organizationId },
        include: {
          _count: {
            select: { documents: true, agentAccess: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      return NextResponse.json({ ok: true, folders });
    } catch (err) {
      log.error('[Folders API] Erreur récupération dossiers', {
        err,
        organizationId: resolved.organizationId,
      });
      return jsonError('INTERNAL_ERROR', 500, 'Impossible de récupérer les dossiers.');
    }
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const json = await req.json().catch(() => null);
    const parsed = CreateFolderSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400, 'Nom de dossier invalide.');
    }

    const quotaCheck = await QuotaGuard.assertCanCreateFolder(resolved.organizationId);
    if (!quotaCheck.allowed) {
      return jsonError('QUOTA_EXCEEDED', 403, quotaCheck.reason || 'Limite de dossiers atteinte.');
    }

    try {
      const folder = await prisma.knowledgeFolder.create({
        data: {
          organizationId: resolved.organizationId,
          name: parsed.data.name,
        },
      });

      return NextResponse.json({ ok: true, folder }, { status: 201 });
    } catch (err) {
      log.error('[Folders API] Erreur création dossier', {
        err,
        organizationId: resolved.organizationId,
      });
      return jsonError('CREATE_FAILED', 500, 'Impossible de créer le dossier.');
    }
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return jsonError('MISSING_ID', 400, 'Identifiant du dossier requis.');
    }

    const folder = await prisma.knowledgeFolder.findFirst({
      where: { id, organizationId: resolved.organizationId },
      select: { id: true },
    });

    if (!folder) {
      return jsonError('NOT_FOUND', 404, 'Dossier introuvable.');
    }

    await prisma.knowledgeFolder.delete({
      where: { id: folder.id },
    });

    return NextResponse.json({ ok: true });
  });
}
