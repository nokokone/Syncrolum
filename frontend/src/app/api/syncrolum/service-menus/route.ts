export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

const ServiceMenuItemSchema = z.object({
  id: z.string().optional(),
  calendarId: z.string(),
  categoryName: z.string().default('Général'),
  imageUrl: z.string().url().optional().nullable(),
  displayOrder: z.number().int().default(0),
});

const UpsertServiceMenuSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().max(1000).optional().nullable(),
  items: z.array(ServiceMenuItemSchema).default([]),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const menus = await prisma.serviceMenu.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        items: {
          include: {
            calendar: {
              select: {
                id: true,
                name: true,
                slug: true,
                description: true,
                color: true,
                totalPriceCents: true,
                currency: true,
              },
            },
          },
          orderBy: { displayOrder: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items: menus });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpsertServiceMenuSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const menu = await prisma.$transaction(async (tx) => {
      let menuId = d.id;
      if (menuId) {
        const existing = await tx.serviceMenu.findFirst({
          where: { id: menuId, organizationId: auth.organizationId },
        });
        if (!existing) throw new Error('MENU_NOT_FOUND');

        await tx.serviceMenu.update({
          where: { id: menuId },
          data: {
            title: d.title,
            slug: d.slug,
            description: d.description ?? null,
          },
        });

        await tx.serviceMenuItem.deleteMany({ where: { serviceMenuId: menuId } });
      } else {
        const created = await tx.serviceMenu.create({
          data: {
            organizationId: auth.organizationId,
            title: d.title,
            slug: d.slug,
            description: d.description ?? null,
          },
        });
        menuId = created.id;
      }

      if (d.items.length > 0) {
        await tx.serviceMenuItem.createMany({
          data: d.items.map((item, index) => ({
            serviceMenuId: menuId!,
            calendarId: item.calendarId,
            categoryName: item.categoryName || 'Général',
            imageUrl: item.imageUrl ?? null,
            displayOrder: item.displayOrder ?? index,
          })),
        });
      }

      return tx.serviceMenu.findUnique({
        where: { id: menuId },
        include: {
          items: {
            include: {
              calendar: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  description: true,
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
    });

    return NextResponse.json({ ok: true, menu });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'MISSING_ID' }, { status: 400 });

    const existing = await prisma.serviceMenu.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

    await prisma.serviceMenu.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
