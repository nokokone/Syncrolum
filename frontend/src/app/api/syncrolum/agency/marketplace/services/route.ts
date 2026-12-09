export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getAgencyServiceOffers,
  createServiceOrderRequest,
} from '@/lib/server/marketplace/service';

const CreateOrderSchema = z.object({
  offerId: z.string().optional().nullable(),
  contactName: z.string().trim().min(2),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const data = await getAgencyServiceOffers();
    return NextResponse.json(data);
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors du chargement des offres de services.',
      },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = CreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const order = await createServiceOrderRequest(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, order });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la soumission de la demande.',
      },
      { status: 400 },
    );
  }
}
