export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listCustomValues,
  createCustomValue,
  updateCustomValue,
  deleteCustomValue,
  checkUserIsAdmin,
  SettingsNotFoundError,
} from '@/lib/server/settings/service';

const CreateSchema = z.object({
  name: z.string().trim().min(1, 'Nom requis').max(100),
  value: z.string().max(5000),
  folderId: z.string().optional().nullable(),
});

const UpdateSchema = z.object({
  id: z.string().min(1, 'ID requis'),
  name: z.string().trim().max(100).optional(),
  value: z.string().max(5000).optional(),
  folderId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const url = new URL(req.url);
  const folderId = url.searchParams.get('folderId') || undefined;
  const search = url.searchParams.get('search') || undefined;

  try {
    const values = await listCustomValues(gate.organizationId, { folderId, search });
    return NextResponse.json({ values });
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
    const val = await createCustomValue(gate.organizationId, {
      ...parsed.data,
      folderId: parsed.data.folderId ?? undefined,
    });
    return NextResponse.json({ success: true, customValue: val }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) ||
        'Impossible de créer la valeur personnalisée',
    );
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
    const updated = await updateCustomValue(gate.organizationId, parsed.data.id, {
      name: parsed.data.name,
      value: parsed.data.value,
      folderId: parsed.data.folderId ?? undefined,
    });
    return NextResponse.json({ success: true, customValue: updated });
  } catch (err: unknown) {
    if (err instanceof SettingsNotFoundError) return jsonError(404, err.message);
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de mettre à jour la valeur',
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
    await deleteCustomValue(gate.organizationId, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer la valeur',
    );
  }
}
