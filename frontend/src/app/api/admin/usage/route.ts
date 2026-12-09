// V5.5 §F-C1 — GET /api/admin/usage
//
// SUPERADMIN-only read on OrganizationUsage rows. Shows "coût par
// sous-compte" for a given period or across the current day.
//
// Query params:
//   organizationId — optional. When absent, returns every org's rows for
//                    the given period (useful for a billing dashboard).
//   bucket         — optional, one of sms/email/ai_tokens/upload_bytes.
//   period         — optional. Defaults to today's daily key (UTC
//                    YYYY-MM-DD). Pass a month key (YYYY-MM) to filter
//                    monthly rollups when they exist.
//   cursor / limit — standard pagination (CLAUDE.md paginate helper).
//
// Pattern mirrors `/api/admin/outbox` (requireAdmin('SUPERADMIN') →
// enforceAdminRateLimit → parse → findMany → buildPage → serialize).
// ADMIN sees aggregated rows per their own org via a different route
// (TBD); this route is intentionally SUPERADMIN-only because cross-org
// counters leak tenant volumes.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import type { OrganizationUsage, Prisma } from '@prisma/client';
import { requireSuperadmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { prisma } from '@/lib/server/prisma';
import { buildPage, clampLimit, cursorWhere, decodeCursor } from '@/lib/server/pagination/paginate';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { dailyPeriod } from '@/lib/server/usage';

type UsageBucket = 'sms' | 'email' | 'ai_tokens' | 'upload_bytes';
const VALID_BUCKETS = new Set<UsageBucket>(['sms', 'email', 'ai_tokens', 'upload_bytes']);

interface SerializedUsage {
  id: string;
  organizationId: string;
  bucket: string;
  period: string;
  // Numbers big enough to break JSON (BigInt > 2^53) arrive as strings.
  // The admin UI should prefer the `count` field but fall back to
  // `countRaw` when it needs exact comparisons for billing.
  count: number;
  countRaw: string;
  costCentsXof: number | null;
  createdAt: string;
  updatedAt: string;
}

function serialize(u: OrganizationUsage): SerializedUsage {
  const raw = u.count;
  const asNumber = Number(raw);
  return {
    id: u.id,
    organizationId: u.organizationId,
    bucket: u.bucket,
    period: u.period,
    count: Number.isSafeInteger(asNumber) ? asNumber : Number.MAX_SAFE_INTEGER,
    countRaw: raw.toString(),
    costCentsXof: u.costCentsXof,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireSuperadmin();
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const url = req.nextUrl;
    const organizationId = url.searchParams.get('organizationId');
    const bucketParam = url.searchParams.get('bucket');
    const bucket =
      bucketParam && VALID_BUCKETS.has(bucketParam as UsageBucket)
        ? (bucketParam as UsageBucket)
        : null;
    const period = url.searchParams.get('period') ?? dailyPeriod();
    const limit = clampLimit(url.searchParams.get('limit'));
    const cursor = decodeCursor(url.searchParams.get('cursor'));

    const where: Prisma.OrganizationUsageWhereInput = {
      period,
      ...(organizationId ? { organizationId } : {}),
      ...(bucket ? { bucket } : {}),
      ...cursorWhere(cursor),
    };

    const rows = await prisma.organizationUsage.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });

    const page = buildPage(rows, limit);
    return NextResponse.json(
      {
        period,
        items: page.items.map(serialize),
        nextCursor: page.nextCursor,
      },
      { headers: { 'x-request-id': ctx.requestId } },
    );
  });
}
