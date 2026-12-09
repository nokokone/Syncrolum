export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { getPartnerProfiles, createPartnerJobRequest } from '@/lib/server/marketplace/service';

const CreateJobSchema = z.object({
  partnerId: z.string().optional().nullable(),
  title: z.string().trim().min(3),
  description: z.string().trim().min(10),
  budget: z.string().trim().optional().nullable(),
  timeline: z.string().trim().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const url = new URL(req.url);
  const tier = url.searchParams.get('tier') || undefined;
  const industry = url.searchParams.get('industry') || undefined;
  const search = url.searchParams.get('search') || undefined;

  try {
    const data = await getPartnerProfiles({ tier, industry, search });
    return NextResponse.json(data);
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors du chargement de l’annuaire partenaires.',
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

  const parsed = CreateJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données de mission invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const job = await createPartnerJobRequest(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, job });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la création de la mission.',
      },
      { status: 400 },
    );
  }
}
