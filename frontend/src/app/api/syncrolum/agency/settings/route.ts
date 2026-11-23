export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { getAgencySettings, updateAgencySettings } from '@/lib/server/agency/service';

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const settings = await getAgencySettings(auth.agencyId);
    return NextResponse.json({ settings });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'GET_SETTINGS_ERROR' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const updated = await updateAgencySettings(auth.agencyId, body);
    return NextResponse.json({ success: true, settings: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'UPDATE_SETTINGS_ERROR' }, { status: 400 });
  }
}
