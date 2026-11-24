export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { getMarketplaceAppsList } from '@/lib/server/marketplace/service';
import { resolveMarketplaceCallerContext } from '@/lib/server/marketplace/auth';

export async function GET(req: NextRequest) {
  const context = await resolveMarketplaceCallerContext(req);
  if (context instanceof NextResponse) return context;
  const { agencyId, organizationId } = context;

  const url = new URL(req.url);
  const tab = (url.searchParams.get('tab') as 'ALL' | 'INSTALLED') || 'ALL';
  const category = url.searchParams.get('category') || undefined;
  const search = url.searchParams.get('search') || undefined;
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = parseInt(url.searchParams.get('limit') || '12', 10);

  try {
    const result = await getMarketplaceAppsList({
      tab,
      category,
      search,
      page,
      limit,
      agencyId,
      organizationId,
    });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la récupération des applications.' },
      { status: 500 },
    );
  }
}
