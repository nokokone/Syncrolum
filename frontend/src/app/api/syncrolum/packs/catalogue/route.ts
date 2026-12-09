export const runtime = 'nodejs';

// GET /api/syncrolum/packs/catalogue — returns the MLM pack catalogue
// visible to the caller's active organization. Config-driven (no Prisma
// model yet): sources rows from `lib/server/packs/catalogue.ts` and
// serializes them to a stable DTO. Multi-tenant safety is via
// requireUserAndOrg; the catalogue itself is universal today.
//
// Future: a `Pack` Prisma model can override or extend these rows per
// organization without breaking the client contract.

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import {
  PACK_CATALOGUE,
  type PackCatalogueEntry,
  type PackStatus,
  type PackTier,
} from '@/lib/server/packs/catalogue';

export interface PackDTO {
  id: string;
  name: string;
  pitch: string;
  priceFcfa: number;
  commissionPct: number;
  commissionAmountFcfa: number;
  sales: number;
  status: PackStatus;
  monogram: string;
  tier: PackTier;
}

export interface PacksCatalogueResponse {
  ok: true;
  packs: PackDTO[];
  kpis: {
    activeCount: number;
    totalSales: number;
    grossVolumeFcfa: number;
    averageCommissionPct: number;
  };
}

function toDto(entry: PackCatalogueEntry): PackDTO {
  const commissionAmountFcfa = Math.round((entry.priceFcfa * entry.commissionPct) / 100);
  return {
    id: entry.id,
    name: entry.name,
    pitch: entry.pitch,
    priceFcfa: entry.priceFcfa,
    commissionPct: entry.commissionPct,
    commissionAmountFcfa,
    sales: entry.sales,
    status: entry.status,
    monogram: entry.monogram,
    tier: entry.tier,
  };
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const packs: PackDTO[] = PACK_CATALOGUE.map(toDto);
    const active = packs.filter((p) => p.status === 'active');
    const totalSales = packs.reduce((sum, p) => sum + p.sales, 0);
    const grossVolumeFcfa = packs.reduce((sum, p) => sum + p.sales * p.priceFcfa, 0);
    const averageCommissionPct =
      active.length > 0
        ? Math.round(active.reduce((sum, p) => sum + p.commissionPct, 0) / active.length)
        : 0;

    const body: PacksCatalogueResponse = {
      ok: true,
      packs,
      kpis: {
        activeCount: active.length,
        totalSales,
        grossVolumeFcfa,
        averageCommissionPct,
      },
    };
    return NextResponse.json(body);
  });
}
