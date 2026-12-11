export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getAgencyResellingConfigs,
  updateAgencyResellingConfigs,
} from '@/lib/server/agency/service';

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const url = new URL(req.url);
  const organizationId = url.searchParams.get('organizationId') || undefined;

  try {
    const services = await getAgencyResellingConfigs(auth.agencyId, organizationId);
    return NextResponse.json({ services });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'GET_RESELLING_ERROR' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const { organizationId, configs } = body;
    const results = await updateAgencyResellingConfigs(
      auth.agencyId,
      organizationId || null,
      configs,
    );
    return NextResponse.json({ success: true, results });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'UPDATE_RESELLING_ERROR' }, { status: 400 });
  }
}
