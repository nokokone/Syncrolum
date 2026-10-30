// GET /api/syncrolum/brand-board - the single BrandBoard for current org (defaults if none)
// PUT /api/syncrolum/brand-board - upsert
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const HEX = /^#(?:[0-9a-fA-F]{3}){1,2}$/;

const Body = z.object({
  primaryColor: z.string().regex(HEX).optional(),
  secondaryColor: z.string().regex(HEX).optional(),
  accentColor: z.string().regex(HEX).optional(),
  neutralDark: z.string().regex(HEX).optional(),
  neutralLight: z.string().regex(HEX).optional(),
  headingFont: z.string().trim().min(1).max(60).optional(),
  bodyFont: z.string().trim().min(1).max(60).optional(),
  logoLightUrl: z.string().url().max(2000).nullable().optional(),
  logoDarkUrl: z.string().url().max(2000).nullable().optional(),
  faviconUrl: z.string().url().max(2000).nullable().optional(),
  tagline: z.string().max(200).nullable().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const board = await prisma.brandBoard.findUnique({
      where: { organizationId: auth.organizationId },
    });
    return NextResponse.json({ board });
  });
}

export async function PUT(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;
    const data: Prisma.BrandBoardUncheckedCreateInput = {
      organizationId: auth.organizationId,
    };
    for (const k of Object.keys(d) as (keyof typeof d)[]) {
      const v = d[k];
      if (v !== undefined) (data as Record<string, unknown>)[k] = v;
    }
    const board = await prisma.brandBoard.upsert({
      where: { organizationId: auth.organizationId },
      create: data,
      update: data,
    });
    return NextResponse.json({ ok: true, board });
  });
}
