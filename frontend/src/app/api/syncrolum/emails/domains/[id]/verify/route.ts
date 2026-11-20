import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { verifyDomainDns } from '@/lib/syncrolum/emails/dns-verifier';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const ctx = await requireUserAndOrg(req, { needCsrf: false });
    if (ctx instanceof NextResponse) return ctx;

    const { id } = await params;

    const domain = await prisma.emailDomain.findUnique({
      where: { id },
    });

    if (!domain || domain.organizationId !== ctx.organizationId) {
      return jsonError('NOT_FOUND', 404);
    }

    try {
      const result = await verifyDomainDns(id);

      return NextResponse.json({
        ok: true,
        verification: result,
      });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        { ok: false, error: 'VERIFICATION_FAILED', message: errorMsg },
        { status: 500 },
      );
    }
  });
}
