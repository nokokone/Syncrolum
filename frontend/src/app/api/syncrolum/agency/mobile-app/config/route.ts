export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getAgencyMobileAppConfig,
  updateAgencyMobileAppConfig,
} from '@/lib/server/mobile-app/service';

const UpdateConfigSchema = z.object({
  showDownloadLinkToClients: z.boolean().optional(),
  appType: z.enum(['CUSTOM_BRAND', 'GENERIC', 'PLATFORM']).optional(),
  customIosUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  customAndroidUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const data = await getAgencyMobileAppConfig(auth.agencyId);
    return NextResponse.json(data);
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la récupération de la configuration mobile',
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

  const parsed = UpdateConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const result = await updateAgencyMobileAppConfig(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la mise à jour de la configuration mobile',
      },
      { status: 500 },
    );
  }
}
