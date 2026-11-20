export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

const ToggleConnectionSchema = z.object({
  provider: z.string(), // GOOGLE, OUTLOOK, ICLOUD, CALENDLY, ZOOM, TEAMS, GOOGLE_ORGANIC
  isActive: z.boolean().default(true),
  accountEmail: z.string().optional().nullable(),
});

const UpdatePrivateModeSchema = z.object({
  privateMode: z.boolean(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [connections, accountPrefs] = await Promise.all([
      prisma.calendarConnection.findMany({
        where: {
          organizationId: auth.organizationId,
          userId: auth.userId,
        },
      }),
      prisma.calendarAccountPreferences.findUnique({
        where: { organizationId: auth.organizationId },
        select: { hideEventDetailsPrivate: true },
      }),
    ]);

    return NextResponse.json({
      connections,
      privateMode: accountPrefs?.hideEventDetailsPrivate ?? false,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);

    // Si c'est un update de privateMode
    if (body && typeof body.privateMode === 'boolean') {
      const parsedPrivate = UpdatePrivateModeSchema.safeParse(body);
      if (!parsedPrivate.success) {
        return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
      }

      await prisma.calendarAccountPreferences.upsert({
        where: { organizationId: auth.organizationId },
        update: { hideEventDetailsPrivate: parsedPrivate.data.privateMode },
        create: {
          organizationId: auth.organizationId,
          hideEventDetailsPrivate: parsedPrivate.data.privateMode,
        },
      });

      return NextResponse.json({ ok: true, privateMode: parsedPrivate.data.privateMode });
    }

    const parsed = ToggleConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const existing = await prisma.calendarConnection.findFirst({
      where: {
        organizationId: auth.organizationId,
        userId: auth.userId,
        provider: d.provider,
      },
    });

    let connection;
    if (existing) {
      connection = await prisma.calendarConnection.update({
        where: { id: existing.id },
        data: {
          isActive: d.isActive,
          accountEmail: d.accountEmail ?? null,
        },
      });
    } else {
      connection = await prisma.calendarConnection.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          provider: d.provider,
          isActive: d.isActive,
          accountEmail: d.accountEmail ?? null,
        },
      });
    }

    return NextResponse.json({ ok: true, connection });
  });
}
