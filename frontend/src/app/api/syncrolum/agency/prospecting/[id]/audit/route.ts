export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { prisma } from '@/lib/server/prisma';
import { generateMarketingAuditReport } from '@/lib/server/agency/service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  const report = await prisma.marketingAuditReport.findFirst({
    where: { prospectId: id, prospect: { agencyId: auth.agencyId } },
    orderBy: { generatedAt: 'desc' },
    include: { prospect: true },
  });

  if (!report) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  return NextResponse.json({ report });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = await req.json().catch(() => ({}));
    const report = await generateMarketingAuditReport(auth.agencyId, id, body.websiteUrl);
    return NextResponse.json({ success: true, report });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'GENERATE_AUDIT_ERROR' }, { status: 400 });
  }
}
