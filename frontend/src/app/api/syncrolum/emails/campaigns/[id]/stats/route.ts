export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const isCsvExport = searchParams.get('export') === 'csv';

    const campaign = await prisma.emailCampaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!campaign) return jsonError('NOT_FOUND', 404);

    const recipients = await prisma.emailCampaignRecipient.findMany({
      where: { campaignId: id },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        email: true,
        status: true,
        errorMessage: true,
        updatedAt: true,
      },
    });

    // Si export CSV demandé
    if (isCsvExport) {
      const csvHeader = 'Email,Statut,Erreur,Dernière mise à jour\n';
      const csvRows = recipients
        .map(
          (r) =>
            `"${r.email}","${r.status}","${(r.errorMessage || '').replace(/"/g, '""')}","${r.updatedAt.toISOString()}"`,
        )
        .join('\n');

      return new NextResponse(csvHeader + csvRows, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="campaign-${id}-stats.csv"`,
        },
      });
    }

    // Calcul des statistiques
    const counts: Record<string, number> = {};
    for (const r of recipients) {
      counts[r.status] = (counts[r.status] || 0) + 1;
    }

    const total = recipients.length;
    const delivered =
      (counts['DELIVERED'] || 0) + (counts['OPENED'] || 0) + (counts['CLICKED'] || 0);
    const opened = counts['OPENED'] || 0;
    const clicked = counts['CLICKED'] || 0;
    const softBounces = counts['SOFT_BOUNCE'] || 0;
    const hardBounces = counts['HARD_BOUNCE'] || 0;
    const complaints = counts['COMPLAINT'] || 0;
    const unsubscribed = counts['UNSUBSCRIBED'] || 0;
    const failed = counts['FAILED'] || 0;
    const queued = counts['QUEUED'] || 0;

    return NextResponse.json({
      campaign: {
        id: campaign.id,
        name: campaign.name,
        subject: campaign.subject,
        status: campaign.status,
        sentAt: campaign.sentAt,
      },
      stats: {
        total,
        delivered,
        opened,
        clicked,
        softBounces,
        hardBounces,
        complaints,
        unsubscribed,
        failed,
        queued,
        deliveryRate: total > 0 ? Math.round((delivered / total) * 100) : 0,
        openRate: delivered > 0 ? Math.round((opened / delivered) * 100) : 0,
        clickRate: delivered > 0 ? Math.round((clicked / delivered) * 100) : 0,
        bounceRate: total > 0 ? Math.round(((softBounces + hardBounces) / total) * 100) : 0,
      },
      recipients: recipients.slice(0, 100), // Les 100 plus récents
    });
  });
}
