// ADMIN-WEBHOOK-FEED — GET /api/admin/payments/webhooks
//
// Paginated read-only view of the WebhookLog table — powers the SUPERADMIN
// payments monitoring panel introduced after the 4-wave payments refactor
// (Stripe adapter + webhook, PayPal adapter + webhook, UI selector). The
// panel lets operators debug provider deliveries in prod:
//
//   - Which events arrived (provider, eventType, externalId)
//   - Whether they were processed (processedAt) or deduped (processedAt
//     null + existing row suggests an in-flight tx; processedAt set
//     means the Serializable tx committed and the handlers ran)
//   - Rough age (createdAt) to compare with provider dashboards
//
// Pattern mirrors /api/admin/outbox (OBS-01):
//   requireAdmin('ADMIN') → enforceAdminRateLimit → parse filters →
//   prisma.webhookLog.findMany(take=limit+1) → buildPage(rows, limit) →
//   serialize + return.
//
// Field whitelist excludes `payload` (often large JSON, 10KB+ for a
// Stripe event). The UI shows a payload-preview modal that fetches a
// single row via a future `/[id]` route if needed — kept out of the
// list response to keep listings cheap.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import type { WebhookLog, Prisma } from '@prisma/client';
import { requireAdmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { prisma } from '@/lib/server/prisma';
import { buildPage, clampLimit, cursorWhere, decodeCursor } from '@/lib/server/pagination/paginate';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

const VALID_PROVIDERS = new Set(['stripe', 'paypal', 'saspay', 'bictorys']);

type ProcessedFilter = 'processed' | 'pending' | null;

export interface WebhookLogDTO {
  id: string;
  provider: string;
  externalId: string;
  eventType: string;
  processedAt: string | null;
  createdAt: string;
}

export interface WebhookLogListResponse {
  items: WebhookLogDTO[];
  nextCursor: string | null;
}

function serialize(w: WebhookLog): WebhookLogDTO {
  return {
    id: w.id,
    provider: w.provider,
    externalId: w.externalId,
    eventType: w.eventType,
    processedAt: w.processedAt ? w.processedAt.toISOString() : null,
    createdAt: w.createdAt.toISOString(),
  };
}

function parseProcessed(raw: string | null): ProcessedFilter {
  if (raw === 'processed' || raw === 'pending') return raw;
  return null;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireAdmin('ADMIN');
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const url = req.nextUrl;
    const providerParam = url.searchParams.get('provider')?.toLowerCase().trim() ?? null;
    const provider = providerParam && VALID_PROVIDERS.has(providerParam) ? providerParam : null;
    const eventType = url.searchParams.get('eventType')?.trim() ?? null;
    const processed = parseProcessed(url.searchParams.get('processed'));
    const limit = clampLimit(url.searchParams.get('limit'));
    const cursor = decodeCursor(url.searchParams.get('cursor'));

    const where: Prisma.WebhookLogWhereInput = {
      ...(provider ? { provider } : {}),
      ...(eventType ? { eventType } : {}),
      ...(processed === 'processed' ? { processedAt: { not: null } } : {}),
      ...(processed === 'pending' ? { processedAt: null } : {}),
      ...cursorWhere(cursor),
    };

    const rows = await prisma.webhookLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      select: {
        id: true,
        provider: true,
        externalId: true,
        eventType: true,
        processedAt: true,
        createdAt: true,
      },
    });

    const page = buildPage(rows as unknown as WebhookLog[], limit);
    const body: WebhookLogListResponse = {
      items: page.items.map(serialize),
      nextCursor: page.nextCursor,
    };
    return NextResponse.json(body, { headers: { 'x-request-id': ctx.requestId } });
  });
}
