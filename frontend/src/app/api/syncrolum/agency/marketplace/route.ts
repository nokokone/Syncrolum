export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { getMarketplaceCatalog } from '@/lib/server/agency/service';

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const apps = await getMarketplaceCatalog(auth.agencyId);
    return NextResponse.json({ apps });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'MARKETPLACE_ERROR' }, { status: 500 });
  }
}
