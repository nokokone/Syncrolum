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
    const status = url.searchParams.get('status');
    const channel = url.searchParams.get('channel');
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '50', 10), 1), 100);

    const logs = await prisma.messageDispatchLog.findMany({
      where: {
        organizationId: ctx.organizationId,
        ...(status ? { status } : {}),
        ...(channel ? { resolvedChannel: channel } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l.id,
        contactId: l.contactId,
        recipientPhone: l.recipientPhone,
        requestedChannel: l.requestedChannel,
        resolvedChannel: l.resolvedChannel,
        providerUsed: l.providerUsed,
        fallbackCount: l.fallbackCount,
        attempts: l.attemptsJson,
        status: l.status,
        billedXof: l.billedXof,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  });
}
