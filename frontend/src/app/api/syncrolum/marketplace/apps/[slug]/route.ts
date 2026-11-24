export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { getMarketplaceAppBySlug } from '@/lib/server/marketplace/service';
import { resolveMarketplaceCallerContext } from '@/lib/server/marketplace/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const context = await resolveMarketplaceCallerContext(req);
  if (context instanceof NextResponse) return context;
  const { agencyId, organizationId } = context;
  const { slug } = await params;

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
