export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { planLimitErrorResponse } from '@/lib/server/middleware/require-capability';
import { convertProspectToSubAccount } from '@/lib/server/agency/service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const subAccount = await convertProspectToSubAccount(auth.agencyId, auth.userId, id);
    return NextResponse.json({ success: true, subAccount });
  } catch (err: any) {
    const denied = planLimitErrorResponse(err);
    if (denied) return denied;
    return NextResponse.json({ error: err.message || 'CONVERT_ERROR' }, { status: 400 });
  }
}
