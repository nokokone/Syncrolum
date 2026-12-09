export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../../_helpers';
import { verifyDomainDns } from '@/lib/ai-studio/deployment-engine';

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string; domainId: string }> },
) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    try {
      const auth = await requireUserAndOrg(req, { needCsrf: true });
      if (auth instanceof NextResponse) {
        return auth;
      }

      const { id: projectId, domainId } = await props.params;

      const result = await verifyDomainDns({
        domainId,
        projectId,
        organizationId: auth.organizationId,
      });

      return NextResponse.json({
        success: result.success,
        result,
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) || 'Erreur lors de la vérification DNS',
        500,
      );
    }
  });
}
