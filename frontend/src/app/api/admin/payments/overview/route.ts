// ADMIN-PAYMENTS-OVERVIEW — GET /api/admin/payments/overview
//
// Aggregated snapshot powering the SUPERADMIN payments dashboard
// (/admin/payments/overview). Single endpoint returning KPIs for two
// time windows (24h, 7d) across Orders + Webhooks + Outbox so the UI
// never has to orchestrate multiple parallel fetches.
//
// Design: every aggregation uses Prisma groupBy / count — no raw SQL.
// All 6 queries run in parallel via Promise.all. The window bounds are
// computed once at request time; a tiny (<1s) clock skew doesn't matter
// at this granularity.
//
// Observability: wrapped in withRequestContext; the response carries a
// generatedAt timestamp so the client can label the "snapshot age" in
// the UI (helps distinguish "my refresh landed" vs "cache from earlier").
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

const WINDOW_24H_MS = 24 * 60 * 60 * 1000;
const WINDOW_7D_MS = 7 * WINDOW_24H_MS;

const PROVIDERS = ['stripe', 'paypal', 'saspay', 'bictorys'] as const;
type ProviderId = (typeof PROVIDERS)[number];

const ORDER_STATUSES = ['PENDING', 'PAID', 'CANCELLED', 'EXPIRED', 'FAILED', 'REFUNDED'] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];

const OUTBOX_STATUSES = ['PENDING', 'SENT', 'FAILED', 'DEAD'] as const;
type OutboxStatus = (typeof OUTBOX_STATUSES)[number];

export interface OrdersBucketDTO {
  total: number;
  byStatus: Record<OrderStatus, number>;
  byProvider: Record<ProviderId, number>;
  successRatePercent: number | null;
}

export interface WebhooksBucketDTO {
  total: number;
  processed: number;
  pending: number;
  byProvider: Record<ProviderId, number>;
}

export interface WindowDTO {
  since: string;
  orders: OrdersBucketDTO;
  webhooks: WebhooksBucketDTO;
}

export interface OverviewResponse {
  generatedAt: string;
  windows: {
    '24h': WindowDTO;
    '7d': WindowDTO;
  };
  outbox: Record<OutboxStatus, number>;
  providersConfigured: Record<ProviderId, boolean>;
}

function emptyOrderStatusMap(): Record<OrderStatus, number> {
  return { PENDING: 0, PAID: 0, CANCELLED: 0, EXPIRED: 0, FAILED: 0, REFUNDED: 0 };
}

function emptyProviderMap(): Record<ProviderId, number> {
  return { stripe: 0, paypal: 0, saspay: 0, bictorys: 0 };
}

function emptyOutboxMap(): Record<OutboxStatus, number> {
  return { PENDING: 0, SENT: 0, FAILED: 0, DEAD: 0 };
}

/**
 * Success-rate denominator: PAID + FAILED + CANCELLED + EXPIRED.
 * REFUNDED counts as PAID (the money did arrive), PENDING is excluded
 * (still in-flight, no verdict). Returns null if the window is empty
 * (avoids a misleading "0%" on a quiet day).
 */
function successRate(byStatus: Record<OrderStatus, number>): number | null {
  const paid = byStatus.PAID + byStatus.REFUNDED;
  const total = paid + byStatus.FAILED + byStatus.CANCELLED + byStatus.EXPIRED;
  if (total === 0) return null;
  return Math.round((paid / total) * 1000) / 10; // 1-decimal precision
}

async function aggregateOrders(since: Date): Promise<OrdersBucketDTO> {
  const [byStatus, byProvider] = await Promise.all([
    prisma.order.groupBy({
      by: ['status'],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.order.groupBy({
      by: ['provider'],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
    }),
  ]);

  const statusMap = emptyOrderStatusMap();
  for (const row of byStatus) {
    if (ORDER_STATUSES.includes(row.status as OrderStatus)) {
      statusMap[row.status as OrderStatus] = row._count._all;
    }
  }

  const providerMap = emptyProviderMap();
  for (const row of byProvider) {
    const p = row.provider.toLowerCase();
    if (PROVIDERS.includes(p as ProviderId)) {
      providerMap[p as ProviderId] = row._count._all;
    }
  }

  const total = Object.values(statusMap).reduce((a, b) => a + b, 0);
  return {
    total,
    byStatus: statusMap,
    byProvider: providerMap,
    successRatePercent: successRate(statusMap),
  };
}

async function aggregateWebhooks(since: Date): Promise<WebhooksBucketDTO> {
  const [byProvider, pending] = await Promise.all([
    prisma.webhookLog.groupBy({
      by: ['provider'],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.webhookLog.count({
      where: { createdAt: { gte: since }, processedAt: null },
    }),
  ]);

  const providerMap = emptyProviderMap();
  let total = 0;
  for (const row of byProvider) {
    const p = row.provider.toLowerCase();
    total += row._count._all;
    if (PROVIDERS.includes(p as ProviderId)) {
      providerMap[p as ProviderId] = row._count._all;
    }
  }

  return {
    total,
    processed: total - pending,
    pending,
    byProvider: providerMap,
  };
}

async function aggregateOutbox(): Promise<Record<OutboxStatus, number>> {
  const rows = await prisma.outboxEvent.groupBy({
    by: ['status'],
    _count: { _all: true },
  });
  const map = emptyOutboxMap();
  for (const row of rows) {
    if (OUTBOX_STATUSES.includes(row.status as OutboxStatus)) {
      map[row.status as OutboxStatus] = row._count._all;
    }
  }
  return map;
}

function detectProviderConfig(): Record<ProviderId, boolean> {
  return {
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    paypal: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
    saspay: Boolean(process.env.SASPAY_API_KEY),
    bictorys: Boolean(process.env.BICTORYS_API_KEY),
  };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireAdmin('ADMIN');
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const now = new Date();
    const since24h = new Date(now.getTime() - WINDOW_24H_MS);
    const since7d = new Date(now.getTime() - WINDOW_7D_MS);

    const [orders24h, orders7d, webhooks24h, webhooks7d, outbox] = await Promise.all([
      aggregateOrders(since24h),
      aggregateOrders(since7d),
      aggregateWebhooks(since24h),
      aggregateWebhooks(since7d),
      aggregateOutbox(),
    ]);

    const body: OverviewResponse = {
      generatedAt: now.toISOString(),
      windows: {
        '24h': { since: since24h.toISOString(), orders: orders24h, webhooks: webhooks24h },
        '7d': { since: since7d.toISOString(), orders: orders7d, webhooks: webhooks7d },
      },
      outbox,
      providersConfigured: detectProviderConfig(),
    };

    return NextResponse.json(body, {
      headers: { 'x-request-id': ctx.requestId, 'cache-control': 'private, no-store' },
    });
  });
}
