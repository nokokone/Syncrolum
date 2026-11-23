// GET  /api/syncrolum/sites/qr-codes — list QR codes
// POST /api/syncrolum/sites/qr-codes — create QR code
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  targetUrl: z.string().trim().url(),
  primaryColor: z.string().trim().default('#0d9488'),
  backgroundColor: z.string().trim().default('#ffffff'),
  centerLogoUrl: z.string().trim().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.siteQrCode.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const qr = await prisma.siteQrCode.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        targetUrl: parsed.data.targetUrl,
        fgColor: parsed.data.primaryColor,
        bgColor: parsed.data.backgroundColor,
      },
    });

    return NextResponse.json({ ok: true, qr }, { status: 201 });
  });
}
