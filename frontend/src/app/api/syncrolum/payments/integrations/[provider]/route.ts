export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../../_helpers';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { provider } = await params;
    const upperProvider = provider.toUpperCase();

    await prisma.paymentProviderConfig.deleteMany({
      where: {
        organizationId: auth.organizationId,
        provider: upperProvider,
      },
    });

    return NextResponse.json({ success: true, deleted: upperProvider });
  });
}
