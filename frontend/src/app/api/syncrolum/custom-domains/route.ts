// GET  /api/syncrolum/custom-domains - list for current org
// POST /api/syncrolum/custom-domains - add a hostname. We mint a random
//      verification token (DNS TXT fallback for air-gapped checks) AND,
//      when VERCEL_API_TOKEN+VERCEL_PROJECT_ID are set, attach the hostname
//      to the Vercel project right away. If the attach returns verified=true
//      we flip status=VERIFIED on the spot; otherwise it stays PENDING_DNS
//      until the user calls the /verify endpoint.
export const runtime = 'nodejs';

import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { requireOrgCapability } from '@/lib/server/middleware/require-capability';
import { attachDomain, vercelConfigured } from '@/lib/syncrolum/domains/vercel-client';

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
    // Domaines personnalisés : Unlimited / Growth et au-dessus.
    const gate = await requireOrgCapability(auth.organizationId, 'CAN_CUSTOM_DOMAIN');
    if (gate instanceof NextResponse) return gate;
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

    // Fire-and-forget Vercel attach when configured. The DB row is already
    // persisted — a slow / failing Vercel API should never block the user.
    if (vercelConfigured()) {
      const result = await attachDomain(hostname);
      if (result.ok) {
        await prisma.customDomain.update({
          where: { id: domain.id },
          data: {
            status: result.verified ? 'VERIFIED' : 'PENDING_DNS',
            verifiedAt: result.verified ? new Date() : null,
            lastCheckedAt: new Date(),
            errorMessage: null,
          },
        });
        log.info('customdomain.attach.ok', {
          hostname,
          verified: result.verified,
        });
      } else {
        await prisma.customDomain.update({
          where: { id: domain.id },
          data: {
            status: 'FAILED',
            lastCheckedAt: new Date(),
            errorMessage: result.error.slice(0, 500),
          },
        });
        log.warn('customdomain.attach.failed', { hostname, error: result.error });
      }
    }

    const fresh = await prisma.customDomain.findUnique({ where: { id: domain.id } });
    return NextResponse.json({ ok: true, domain: fresh }, { status: 201 });
  });
}
