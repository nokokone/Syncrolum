// POST /api/syncrolum/ai-studio/projects/[id]/versions/[versionId]/restore — Restauration d'une version antérieure
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../../_helpers';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id, versionId } = await params;

    try {
      const result = await VersionManager.restoreVersionSnapshot(id, versionId, {
        organizationId: auth.organizationId,
        restoredBy: auth.userId || 'Utilisateur',
      });

      return NextResponse.json({
        success: true,
        message: `Version v${result.restoredVersionNumber} restaurée avec succès (nouvel état v${result.newVersionNumber}).`,
        project: result.project,
        restoredVersionNumber: result.restoredVersionNumber,
        newVersionNumber: result.newVersionNumber,
      });
    } catch (err: any) {
      return jsonError(err.message || 'Échec de la restauration de la version.', 400);
    }
  });
}
