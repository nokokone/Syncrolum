// DELETE /api/syncrolum/custom-domains/[id] - remove a hostname.
// When VERCEL_API_TOKEN is configured we also detach the hostname from the
// Vercel project; failure to detach does NOT block the DB delete (the
// hostname can always be removed from Vercel's dashboard afterwards).
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { detachDomain, vercelConfigured } from '@/lib/syncrolum/domains/vercel-client';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const row = await prisma.customDomain.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, hostname: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    if (vercelConfigured()) {
      const result = await detachDomain(row.hostname);
      if (!result.ok) {
        log.warn('customdomain.detach.failed', { hostname: row.hostname, error: result.error });
      }
    }
    await prisma.customDomain.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
