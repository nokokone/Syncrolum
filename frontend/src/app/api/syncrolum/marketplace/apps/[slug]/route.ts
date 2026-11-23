export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { getMarketplaceAppBySlug } from '@/lib/server/marketplace/service';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;
  const { slug } = await params;

  // Resolve caller context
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
    const app = await getMarketplaceAppBySlug(slug, { agencyId, organizationId });
    return NextResponse.json({ app });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Application introuvable' },
      { status: 404 },
    );
  }
}
