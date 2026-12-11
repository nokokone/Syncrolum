export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const request = await prisma.reviewRequest.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!request) {
      return jsonError('NOT_FOUND', 404);
    }

    const updated = await prisma.reviewRequest.update({
      where: { id },
      data: {
        status: 'SENT',
        retries: { increment: 1 },
        sentAt: new Date(),
        errorMessage: null,
      },
    });

    return NextResponse.json({ ok: true, request: updated });
  });
}
