import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;
    const url = new URL(req.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '50', 10) || 50, 200);
    const items = await prisma.smsMessageLog.findMany({
      where: { organizationId: ctx.organizationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        providerConfig: { select: { id: true, name: true, providerKey: true } },
      },
    });
    return NextResponse.json({
      items: items.map((l) => ({
        id: l.id,
        toNumber: l.toNumber,
        fromNumber: l.fromNumber,
        country: l.country,
        body: l.body.slice(0, 160),
        status: l.status,
        attempts: l.attempts,
        errorMessage: l.errorMessage,
        providerMessageId: l.providerMessageId,
        createdAt: l.createdAt,
        provider: l.providerConfig
          ? {
              id: l.providerConfig.id,
              name: l.providerConfig.name,
              key: l.providerConfig.providerKey,
            }
          : null,
      })),
    });
  });
}
