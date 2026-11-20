export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const topic = await prisma.socialListeningTopic.findUnique({
      where: { id },
    });

    if (!topic || topic.organizationId !== auth.organizationId) {
      return jsonError('Sujet introuvable', 404);
    }

    await prisma.socialListeningTopic.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, deletedId: id });
  });
}
