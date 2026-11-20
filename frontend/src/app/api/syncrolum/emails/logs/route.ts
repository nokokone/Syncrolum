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
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '50', 10), 1), 100);

    const logs = await prisma.emailLog.findMany({
      where: {
        organizationId: ctx.organizationId,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l.id,
        contactId: l.contactId,
        fromEmail: l.fromEmail,
        toEmail: l.toEmail,
        subject: l.subject,
        htmlSnapshot: l.htmlSnapshot,
        status: l.status,
        providerUsed: l.providerUsed,
        providerMessageId: l.providerMessageId,
        openCount: l.openCount,
        clickCount: l.clickCount,
        errorMessage: l.errorMessage,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  });
}
