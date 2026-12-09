export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getWhiteLabelAppDraft,
  updateWhiteLabelAppDraft,
  getAgencyMobileAppConfig,
} from '@/lib/server/mobile-app/service';

const UpdateDraftSchema = z.object({
  appName: z.string().trim().min(2).optional(),
  primaryColor: z.string().trim().min(4).max(20).optional(),
  iconLightUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  iconDarkUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  splashScreenUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  menuOrder: z.any().optional(),
  selectedPlan: z.enum(['MONTHLY', 'QUARTERLY']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID']).optional(),
  paymentProvider: z.enum(['STRIPE', 'SASPAY']).optional(),
  storeProfile: z.any().optional(),
  currentStep: z.number().int().min(1).max(4).optional(),
  submit: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const draft = await getWhiteLabelAppDraft(auth.agencyId);
    const { config } = await getAgencyMobileAppConfig(auth.agencyId);
    return NextResponse.json({ draft, config });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la récupération du brouillon',
      },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = UpdateDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const result = await updateWhiteLabelAppDraft(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la mise à jour du constructeur',
      },
      { status: 500 },
    );
  }
}
