// POST /api/syncrolum/snapshots/import
//
// 1. Mode 1-Clic Leader Snapshot : { shareCode: string }
//    Clone atomiquement Funnels, Agents IA, Connaissances RAG et Formations
//    du Leader vers l'organisation courante.
// 2. Mode Héritage Fichier JSON : { content: SnapshotContent }
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import {
  importSnapshotIntoOrganization,
  SNAPSHOT_VERSION,
  type SnapshotContent,
} from '@/lib/syncrolum/snapshots';
import {
  cloneLeaderSnapshot,
  LeaderSnapshotError,
} from '@/lib/syncrolum/snapshots/clone-leader-snapshot';

const ShareCodeImportSchema = z.object({
  shareCode: z.string().trim().min(3).max(50),
});

const LegacyFileImportSchema = z.object({
  content: z
    .object({
      version: z.string(),
      exportedAt: z.string().optional(),
      orgName: z.string().optional(),
    })
    .passthrough(),
  saveAsSnapshot: z.boolean().optional(),
  name: z.string().trim().min(1).max(120).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    // Branch A : Duplication 1-Clic via Code Leader Snapshot
    if (typeof json === 'object' && json !== null && 'shareCode' in json) {
      const parsed = ShareCodeImportSchema.safeParse(json);
      if (!parsed.success) {
        return jsonError('VALIDATION_FAILED', 422, 'Code de duplication invalide.');
      }

      try {
        const result = await cloneLeaderSnapshot({
          shareCode: parsed.data.shareCode,
          targetOrganizationId: auth.organizationId,
        });

        return NextResponse.json(result, { status: 201 });
      } catch (err) {
        if (err instanceof LeaderSnapshotError) {
          return jsonError(err.code, err.status, err.message);
        }
        return jsonError(
          'CLONE_FAILED',
          500,
          err instanceof Error ? err.message : 'Erreur lors du clonage du système.',
        );
      }
    }

    // Branch B : Import fichier Snapshot JSON hérité
    const parsed = LegacyFileImportSchema.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const content = parsed.data.content as unknown as SnapshotContent;
    if (content.version !== SNAPSHOT_VERSION) {
      return jsonError('UNSUPPORTED_SNAPSHOT_VERSION', 400);
    }

    try {
      const counts = await importSnapshotIntoOrganization(auth.organizationId, content);
      return NextResponse.json({ ok: true, counts });
    } catch (err) {
      return jsonError(
        'IMPORT_FAILED',
        500,
        err instanceof Error ? err.message : 'Erreur d’import',
      );
    }
  });
}
