export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';
import { unpublishProject } from '@/lib/ai-studio/deployment-engine';

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    try {
      const auth = await requireUserAndOrg(req, { needCsrf: true });
      if (auth instanceof NextResponse) {
        return auth;
      }

      const { id: projectId } = await props.params;

      const result = await unpublishProject({
        projectId,
        organizationId: auth.organizationId,
        userId: auth.userId,
      });

      return NextResponse.json(result);
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) || 'Erreur lors de la dépublication',
        500,
      );
    }
  });
}
