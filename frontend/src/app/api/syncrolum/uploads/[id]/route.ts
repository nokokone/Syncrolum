// DELETE /api/syncrolum/uploads/[id] — remove the DB row for one of the
// caller's uploads. The underlying Cloudinary object is NOT deleted in
// this MVP: Cloudinary objects are public and may be referenced from
// published landing pages or emails, so hard-deleting them would 404 the
// public asset. A follow-up job can prune orphans; for now this is a
// soft-free of the admin slot only.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const row = await prisma.fileUpload.findFirst({
      where: { id, userId: auth.user.sub },
      select: { id: true },
    });
    if (!row) {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }
    await prisma.fileUpload.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
