export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { assessCampaignRisk } from '@/lib/syncrolum/email/risk-assessor';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const campaign = await prisma.emailCampaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!campaign) return jsonError('NOT_FOUND', 404);

    const assessment = await assessCampaignRisk({
      organizationId: auth.organizationId,
      fromEmail: campaign.fromEmail,
      subject: campaign.subject,
      htmlContent: campaign.htmlContent,
    });

    return NextResponse.json({ assessment });
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return GET(req, { params });
}
