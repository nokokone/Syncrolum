export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  getOpportunitiesSettings,
  updateOpportunitiesSettings,
  checkUserIsAdmin,
} from '@/lib/server/settings/service';

const UpdateSchema = z.object({
  allowMultipleOpportunitiesPerContact: z.boolean(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const settings = await getOpportunitiesSettings(gate.organizationId);
    return NextResponse.json(settings);
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const updated = await updateOpportunitiesSettings(
      gate.organizationId,
      parsed.data.allowMultipleOpportunitiesPerContact,
    );
    return NextResponse.json({ success: true, ...updated });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) ||
        'Impossible de mettre à jour le paramètre',
    );
  }
}
