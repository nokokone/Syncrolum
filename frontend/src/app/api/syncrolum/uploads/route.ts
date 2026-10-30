// GET /api/syncrolum/uploads — list the current user's uploads.
// The upload CREATE flow still lives at /api/upload (multipart, battle-
// tested); this read endpoint is lightweight JSON so the Media page can
// re-fetch after an upload without a full server-component reload.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.fileUpload.findMany({
      where: { userId: auth.user.sub },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        key: true,
        filename: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ items });
  });
}
