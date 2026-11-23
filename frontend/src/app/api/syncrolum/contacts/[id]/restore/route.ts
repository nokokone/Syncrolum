// POST /api/syncrolum/contacts/[id]/restore — restore soft-deleted contact OR permanently delete
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const url = new URL(req.url);
    const permanent = url.searchParams.get('permanent') === 'true';

    const row = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, deletedAt: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    if (permanent) {
      await prisma.contact.delete({ where: { id } });
      return NextResponse.json({ ok: true, message: 'Contact supprimé définitivement.' });
    }

    const restored = await prisma.contact.update({
      where: { id },
      data: { deletedAt: null },
    });

    return NextResponse.json({
      ok: true,
      contact: restored,
      message: 'Contact restauré avec succès.',
    });
  });
}
