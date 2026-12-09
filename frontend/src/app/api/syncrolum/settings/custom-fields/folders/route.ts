export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listCustomFieldFolders,
  createCustomFieldFolder,
  deleteCustomFieldFolder,
  checkUserIsAdmin,
} from '@/lib/server/settings/service';

const CreateSchema = z.object({
  name: z.string().trim().min(1, 'Nom du dossier requis').max(80),
  objectType: z.enum(['CONTACT', 'OPPORTUNITY', 'COMPANY']).optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const url = new URL(req.url);
  const objectType = url.searchParams.get('objectType') || undefined;

  try {
    const folders = await listCustomFieldFolders(gate.organizationId, objectType);
    return NextResponse.json({ folders });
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
    const folder = await createCustomFieldFolder(gate.organizationId, parsed.data);
    return NextResponse.json({ success: true, folder }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de créer le dossier',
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
    await deleteCustomFieldFolder(gate.organizationId, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer le dossier',
    );
  }
}
