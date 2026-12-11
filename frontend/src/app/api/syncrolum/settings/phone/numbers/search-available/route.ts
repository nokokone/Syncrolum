export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { searchAvailableNumbers } from '@/lib/server/phone/service';

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const countryCode = searchParams.get('countryCode') || 'CI';
  const query = searchParams.get('query') || undefined;
  const matchTo = (searchParams.get('matchTo') as any) || 'ANY';
  const capabilitiesRaw = searchParams.get('capabilities');
  const typesRaw = searchParams.get('types');

  const capabilities = capabilitiesRaw
    ? capabilitiesRaw
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    : undefined;
  const types = typesRaw
    ? typesRaw
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    : undefined;

  try {
    const results = searchAvailableNumbers({
      countryCode,
      query,
      matchTo,
      capabilities,
      types,
    });

    return NextResponse.json({
      countryCode: countryCode.toUpperCase(),
      total: results.length,
      numbers: results,
    });
  } catch (err: any) {
    return jsonError(err?.message || 'Erreur lors de la recherche de numéros', 500);
  }
}
