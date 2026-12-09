export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  getSubAccountMobileAppInfo,
  updateSubAccountMobileSettings,
} from '@/lib/server/mobile-app/service';

const SettingsSchema = z.object({
  autoInviteNewUsers: z.boolean(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const info = await getSubAccountMobileAppInfo(auth.organizationId);
    return NextResponse.json(info);
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la récupération des infos mobiles',
      500,
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Corps JSON invalide', 400);
  }

  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const updated = await updateSubAccountMobileSettings(
      auth.organizationId,
      parsed.data.autoInviteNewUsers,
    );
    return NextResponse.json({ success: true, settings: updated });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la mise à jour des paramètres',
      500,
    );
  }
}
