import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const { id } = await params;

    const logRow = await prisma.emailLog.findUnique({
      where: { id },
    });

    if (!logRow || logRow.organizationId !== ctx.organizationId) {
      return jsonError('NOT_FOUND', 404);
    }

    return NextResponse.json({
      log: {
        id: logRow.id,
        organizationId: logRow.organizationId,
        contactId: logRow.contactId,
        fromEmail: logRow.fromEmail,
        toEmail: logRow.toEmail,
        subject: logRow.subject,
        htmlSnapshot: logRow.htmlSnapshot,
        status: logRow.status,
        providerUsed: logRow.providerUsed,
        providerMessageId: logRow.providerMessageId,
        latencyMs: logRow.latencyMs,
        openCount: logRow.openCount,
        clickCount: logRow.clickCount,
        errorMessage: logRow.errorMessage,
        createdAt: logRow.createdAt.toISOString(),
      },
    });
  });
}
