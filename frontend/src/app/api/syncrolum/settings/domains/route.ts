export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listCustomDomains,
  createCustomDomain,
  deleteCustomDomain,
  checkUserIsAdmin,
} from '@/lib/server/settings/service';

const CreateSchema = z.object({
  domain: z.string().trim().min(3, 'Domaine requis').max(100),
  type: z.enum(['FUNNEL', 'WEBSITE', 'BRANDED', 'EMAIL']).optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const domains = await listCustomDomains(gate.organizationId);
    return NextResponse.json({ domains });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function POST(req: NextRequest) {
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

  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const domain = await createCustomDomain(
      gate.organizationId,
      parsed.data.domain,
      parsed.data.type,
    );
    return NextResponse.json({ success: true, domain }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      400,
      (err instanceof Error ? err.message : undefined) || 'Impossible de configurer le domaine',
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
  const id = url.searchParams.get('id');
  if (!id) return jsonError(400, 'ID requis');

  try {
    await deleteCustomDomain(gate.organizationId, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer le domaine',
    );
  }
}
