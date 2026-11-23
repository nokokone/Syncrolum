// GET /api/syncrolum/ai-studio/settings/usage
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { getTenantUsageReport } from '@/lib/ai-studio/governance/quota-enforcer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    try {
      const usageReport = await getTenantUsageReport(auth.organizationId);
      return NextResponse.json({ usage: usageReport });
    } catch (err: any) {
      return jsonError(err?.message || 'Erreur lors de la récupération des consommations.', 500);
    }
  });
}
