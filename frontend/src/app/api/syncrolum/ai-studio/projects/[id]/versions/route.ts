// GET /api/syncrolum/ai-studio/projects/[id]/versions — Liste de l'historique des versions
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    try {
      const versions = await VersionManager.listProjectVersions(id, auth.organizationId);
      return NextResponse.json({ versions });
    } catch (err: any) {
      return jsonError(err.message || 'Erreur lors de la récupération des versions.', 404);
    }
  });
}
