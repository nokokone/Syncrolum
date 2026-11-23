export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { installMarketplaceApp } from '@/lib/server/agency/service';
import { prisma } from '@/lib/server/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ appId: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { appId } = await params;

  try {
    const body = await req.json().catch(() => ({}));
    const installed = await installMarketplaceApp(
      auth.agencyId,
      appId,
      body.organizationId,
      body.resellPriceCents,
    );
    return NextResponse.json({ success: true, installed });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'INSTALL_ERROR' }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ appId: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { appId } = await params;

  try {
    await prisma.installedApp.deleteMany({
      where: {
        appId,
        agencyId: auth.agencyId,
      },
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'UNINSTALL_ERROR' }, { status: 400 });
  }
}
