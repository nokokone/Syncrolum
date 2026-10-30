import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

export const runtime = 'nodejs';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ country: string }> },
) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req);
    if (ctx instanceof NextResponse) return ctx;
    const { country } = await params;
    const rule = await prisma.smsRoutingRule.findUnique({
      where: { organizationId_country: { organizationId: ctx.organizationId, country } },
      select: { id: true },
    });
    if (!rule) return jsonError('NOT_FOUND', 404);
    await prisma.smsRoutingRule.delete({ where: { id: rule.id } });
    return NextResponse.json({ ok: true });
  });
}
