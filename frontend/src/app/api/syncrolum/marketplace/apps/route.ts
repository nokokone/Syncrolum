export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { getMarketplaceAppsList } from '@/lib/server/marketplace/service';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;

  const url = new URL(req.url);
  const tab = (url.searchParams.get('tab') as 'ALL' | 'INSTALLED') || 'ALL';
  const category = url.searchParams.get('category') || undefined;
  const search = url.searchParams.get('search') || undefined;
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = parseInt(url.searchParams.get('limit') || '12', 10);

  // Resolve caller context (agency or active org)
  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get('syncrolum-active-org')?.value;
  const agencyMode = cookieStore.get('syncrolum-agency-mode')?.value === 'true';

  let agencyId: string | null = null;
  let organizationId: string | null = null;

  if (agencyMode) {
    const agency = await prisma.agency.findFirst({
      where: { ownerId: userId },
      select: { id: true },
    });
    if (agency) agencyId = agency.id;
  } else if (activeOrgId) {
    organizationId = activeOrgId;
  }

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
