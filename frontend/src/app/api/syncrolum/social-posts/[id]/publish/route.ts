export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { publishSocialPost } from '@/lib/syncrolum/social/publisher';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctxReq = makeRequestContext(req.headers);
  return withRequestContext(ctxReq, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const post = await prisma.socialPost.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!post) return jsonError('NOT_FOUND', 404);
    const result = await publishSocialPost(id);
    if (result.ok) return NextResponse.json(result);
    return NextResponse.json(
      { ok: false, error: result.error, retryable: result.retryable },
      { status: result.retryable ? 502 : 400 },
    );
  });
}
