// GET /api/syncrolum/automation-catalog — triggers + actions catalog for the picker UI.
export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';
import { AUTOMATION_TRIGGERS, AUTOMATION_ACTIONS } from '@/lib/syncrolum/automations';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({
      triggers: AUTOMATION_TRIGGERS,
      actions: AUTOMATION_ACTIONS,
    });
  });
}
