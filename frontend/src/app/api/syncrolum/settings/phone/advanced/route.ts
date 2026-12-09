export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { getPhoneAdvancedSettings, updatePhoneAdvancedSettings } from '@/lib/server/phone/service';

const AdvancedSchema = z.object({
  voicemailAudioUrl: z.string().trim().nullable().optional(),
  incomingTimeoutSec: z.number().int().min(5).max(120).optional(),
  missedCallTextBackEnabled: z.boolean().optional(),
  missedCallTextBackMessage: z.string().trim().max(1000).nullable().optional(),
  smsComplianceOptOutEnabled: z.boolean().optional(),
  smsOptOutKeywords: z.string().trim().max(200).optional(),
  smsOptOutReply: z.string().trim().max(500).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const settings = await getPhoneAdvancedSettings(auth.organizationId);
    return NextResponse.json({ settings });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la récupération des paramètres avancés',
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

  const parsed = AdvancedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const updated = await updatePhoneAdvancedSettings(auth.organizationId, parsed.data);
    return NextResponse.json({ success: true, settings: updated });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la mise à jour des paramètres avancés',
      500,
    );
  }
}
