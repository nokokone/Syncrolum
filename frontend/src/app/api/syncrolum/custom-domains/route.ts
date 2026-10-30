// GET  /api/syncrolum/custom-domains - list for current org
// POST /api/syncrolum/custom-domains - add a hostname. We mint a random
//      verification token the user must publish as a DNS TXT record at
//      _syncrolum.<hostname>. The actual Vercel attach is done out of band
//      with VERCEL_API_TOKEN; this endpoint only tracks the intent.
export const runtime = 'nodejs';

import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  hostname: z
    .string()
    .trim()
    .toLowerCase()
    .min(4)
    .max(253)
    .regex(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/, 'Invalid hostname'),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.customDomain.findMany({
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
    const hostname = parsed.data.hostname;

    const existing = await prisma.customDomain.findUnique({
      where: { hostname },
      select: { id: true },
    });
    if (existing) return jsonError('HOSTNAME_ALREADY_USED', 409);

    const token = randomBytes(16).toString('hex');
    const domain = await prisma.customDomain.create({
      data: {
        organizationId: auth.organizationId,
        hostname,
        verificationToken: `syncrolum-verify=${token}`,
      },
    });
    return NextResponse.json({ ok: true, domain }, { status: 201 });
  });
}
