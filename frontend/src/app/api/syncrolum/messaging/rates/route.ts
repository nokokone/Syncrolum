import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const url = new URL(req.url);
    const channel = url.searchParams.get('channel');
    const countryCode = url.searchParams.get('countryCode');

    const rates = await prisma.messagingRate.findMany({
      where: {
        isActive: true,
        ...(channel ? { channel } : {}),
        ...(countryCode ? { countryCode: countryCode.toUpperCase() } : {}),
      },
      orderBy: [{ countryCode: 'asc' }, { channel: 'asc' }, { sellPriceXof: 'asc' }],
    });

    return NextResponse.json({
      rates: rates.map((r) => ({
        id: r.id,
        countryCode: r.countryCode,
        dialPrefix: r.dialPrefix,
        channel: r.channel,
        provider: r.provider,
        costXof: r.costXof,
        sellPriceXof: r.sellPriceXof,
        isActive: r.isActive,
        updatedAt: r.updatedAt.toISOString(),
      })),
    });
  });
}
