export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { slug } = await context.params;
    if (!slug) return NextResponse.json({ error: 'MISSING_SLUG' }, { status: 400 });

    const menu = await prisma.serviceMenu.findFirst({
      where: { slug, isActive: true },
      include: {
        organization: { select: { id: true, name: true } },
        items: {
          include: {
            calendar: {
              select: {
                id: true,
                name: true,
                slug: true,
                description: true,
                logoUrl: true,
                color: true,
                totalPriceCents: true,
                currency: true,
              },
            },
          },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    if (!menu) {
      return NextResponse.json({ error: 'SERVICE_MENU_NOT_FOUND' }, { status: 404 });
    }

    return NextResponse.json({ menu });
  });
}
