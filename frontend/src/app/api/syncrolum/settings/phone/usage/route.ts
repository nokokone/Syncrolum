export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { getPhoneUsage } from '@/lib/server/phone/service';

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get('days') || '30', 10);

  try {
    const usage = await getPhoneUsage(auth.organizationId, isNaN(days) ? 30 : days);
    return NextResponse.json(usage);
  } catch (err: any) {
    return jsonError(err?.message || 'Erreur lors de la récupération de la consommation', 500);
  }
}
