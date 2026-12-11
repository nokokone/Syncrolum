// POST /api/syncrolum/custom-domains/[id]/verify
// Ask Vercel to re-check the hostname's DNS. Updates status / verifiedAt /
// errorMessage in the DB. Returns the fresh row.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { requireOrgCapability } from '@/lib/server/middleware/require-capability';
import {
  verifyDomain,
  getDomainStatus,
  attachDomain,
  vercelConfigured,
} from '@/lib/syncrolum/domains/vercel-client';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const gate = await requireOrgCapability(auth.organizationId, 'CAN_CUSTOM_DOMAIN');
    if (gate instanceof NextResponse) return gate;
    if (!vercelConfigured()) return jsonError('VERCEL_NOT_CONFIGURED', 503);
    const { id } = await params;

    const row = await prisma.customDomain.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    // Try verify, fall back to status fetch, fall back to a late attach
    // (the admin may have skipped the attach step if the DB row pre-dates
    // the VERCEL_API_TOKEN being provisioned).
    let result = await verifyDomain(row.hostname);
    if (!result.ok && result.error === 'DOMAIN_NOT_ATTACHED') {
      result = await attachDomain(row.hostname);
    } else if (!result.ok) {
      result = await getDomainStatus(row.hostname);
    }

    if (result.ok) {
      await prisma.customDomain.update({
        where: { id },
        data: {
          status: result.verified ? 'VERIFIED' : 'PENDING_DNS',
          verifiedAt: result.verified ? new Date() : row.verifiedAt,
          lastCheckedAt: new Date(),
          errorMessage: null,
        },
      });
    } else {
      await prisma.customDomain.update({
        where: { id },
        data: {
          status: 'FAILED',
          lastCheckedAt: new Date(),
          errorMessage: result.error.slice(0, 500),
        },
      });
    }

    log.info('customdomain.verify', { hostname: row.hostname, result });
    const fresh = await prisma.customDomain.findUnique({ where: { id } });
    return NextResponse.json({ ok: true, domain: fresh, result });
  });
}
