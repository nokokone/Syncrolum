export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { listNumberPools, createNumberPool } from '@/lib/server/phone/service';

const PoolSchema = z.object({
  name: z.string().trim().min(2, 'Le nom du pool est requis'),
  trackingOption: z.enum(['ALL_VISITORS', 'PPC_SEARCH', 'DIRECT']),
  poolSize: z.number().int().min(2).max(10).default(4),
  forwardingNumber: z.string().trim().min(5, 'Numéro de transfert requis'),
  whisperMessage: z.string().trim().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const pools = await listNumberPools(auth.organizationId);
    return NextResponse.json({ pools });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la récupération des pools',
      500,
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Corps JSON invalide', 400);
  }

  const parsed = PoolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const pool = await createNumberPool(auth.organizationId, parsed.data);
    return NextResponse.json({ success: true, pool }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur lors de la création du pool',
      500,
    );
  }
}
