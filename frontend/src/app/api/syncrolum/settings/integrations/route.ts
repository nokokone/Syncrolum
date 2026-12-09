export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listIntegrations,
  upsertIntegration,
  deleteIntegration,
  checkUserIsAdmin,
} from '@/lib/server/settings/service';

const UpsertSchema = z.object({
  provider: z.string().trim().min(1, 'Fournisseur requis').max(50),
  status: z.enum(['CONNECTED', 'DISCONNECTED', 'ERROR']).optional(),
  config: z.record(z.string(), z.any()).optional().nullable(),
  credentials: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const integrations = await listIntegrations(gate.organizationId);
    return NextResponse.json({ integrations });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function PUT(req: NextRequest) {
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

  const parsed = UpsertSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const integration = await upsertIntegration(gate.organizationId, parsed.data.provider, {
      status: parsed.data.status,
      config: parsed.data.config ?? undefined,
      credentials: parsed.data.credentials ?? undefined,
    });
    return NextResponse.json({ success: true, integration });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) ||
        'Impossible de mettre à jour l’intégration',
    );
  }
}

export async function DELETE(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  const url = new URL(req.url);
  const provider = url.searchParams.get('provider');
  if (!provider) return jsonError(400, 'Paramètre provider requis');

  try {
    await deleteIntegration(gate.organizationId, provider);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer l’intégration',
    );
  }
}
