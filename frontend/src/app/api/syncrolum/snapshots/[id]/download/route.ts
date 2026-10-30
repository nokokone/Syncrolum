// GET /api/syncrolum/snapshots/[id]/download - stream the JSON as a file.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const snapshot = await prisma.snapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { name: true, contentJson: true, createdAt: true },
    });
    if (!snapshot) return new NextResponse('Not found', { status: 404 });

    const safeName = snapshot.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    const date = snapshot.createdAt.toISOString().slice(0, 10);
    const filename = `syncrolum-snapshot-${safeName || 'export'}-${date}.json`;

    const body = JSON.stringify(snapshot.contentJson, null, 2);
    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  });
}
