export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { listRegulatoryBundles, createRegulatoryBundle } from '@/lib/server/phone/service';

const BundleSchema = z.object({
  friendlyName: z.string().trim().min(2, 'Le nom du dossier est requis'),
  countryCode: z.string().trim().min(2).max(4),
  numberType: z.enum(['LOCAL', 'MOBILE', 'TOLL_FREE']).optional(),
  businessName: z.string().trim().min(2, 'Le nom légal de l’entreprise est requis'),
  addressLine: z.string().trim().min(3, 'L’adresse est requise'),
  city: z.string().trim().min(2, 'La ville est requise'),
  postalCode: z.string().trim().min(2, 'Le code postal est requis'),
  documents: z.any().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const bundles = await listRegulatoryBundles(auth.organizationId);
    return NextResponse.json({ bundles });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la récupération des dossiers réglementaires',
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

  const parsed = BundleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const bundle = await createRegulatoryBundle(auth.organizationId, parsed.data);
    return NextResponse.json({ success: true, bundle }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la création du dossier réglementaire',
      500,
    );
  }
}
