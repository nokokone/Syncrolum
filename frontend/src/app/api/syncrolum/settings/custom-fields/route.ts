export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listCustomFields,
  createCustomField,
  updateCustomField,
  deleteCustomField,
  restoreCustomField,
  checkUserIsAdmin,
  SettingsNotFoundError,
} from '@/lib/server/settings/service';

const CreateSchema = z.object({
  name: z.string().trim().min(1, 'Nom du champ requis').max(100),
  fieldKey: z.string().trim().min(1, 'Clé de champ requise').max(60),
  objectType: z.enum(['CONTACT', 'OPPORTUNITY', 'COMPANY']).optional(),
  folderId: z.string().optional().nullable(),
  dataType: z
    .enum([
      'SINGLE_LINE',
      'MULTI_LINE',
      'TEXT_BOX_LIST',
      'NUMBER',
      'PHONE',
      'MONETARY',
      'DROPDOWN_SINGLE',
      'DROPDOWN_MULTIPLE',
      'RADIO',
      'CHECKBOX',
      'DATE_PICKER',
      'FILE_UPLOAD',
      'SIGNATURE',
    ])
    .optional(),
  placeholder: z.string().max(100).optional().nullable(),
  prefillValue: z.string().max(100).optional().nullable(),
  options: z.any().optional().nullable(),
  requiredField: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const UpdateSchema = z.object({
  id: z.string().min(1, 'ID du champ requis'),
  action: z.enum(['update', 'restore']).optional(),
  name: z.string().trim().max(100).optional(),
  folderId: z.string().optional().nullable(),
  placeholder: z.string().max(100).optional().nullable(),
  prefillValue: z.string().max(100).optional().nullable(),
  options: z.any().optional().nullable(),
  requiredField: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const url = new URL(req.url);
  const objectType = url.searchParams.get('objectType') || undefined;
  const folderId = url.searchParams.get('folderId') || undefined;
  const view = (url.searchParams.get('view') as 'all' | 'folders' | 'deleted') || 'all';
  const search = url.searchParams.get('search') || undefined;

  try {
    const fields = await listCustomFields(gate.organizationId, {
      objectType,
      folderId,
      view,
      search,
    });
    return NextResponse.json({ fields });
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
    const field = await createCustomField(gate.organizationId, {
      ...parsed.data,
      folderId: parsed.data.folderId ?? undefined,
      placeholder: parsed.data.placeholder ?? undefined,
      prefillValue: parsed.data.prefillValue ?? undefined,
      options: parsed.data.options ?? undefined,
    });
    return NextResponse.json({ success: true, field }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      400,
      (err instanceof Error ? err.message : undefined) ||
        'Impossible de créer le champ personnalisé',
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
    if (parsed.data.action === 'restore') {
      await restoreCustomField(gate.organizationId, parsed.data.id);
      return NextResponse.json({ success: true, message: 'Champ restauré avec succès' });
    }

    const updated = await updateCustomField(gate.organizationId, parsed.data.id, {
      name: parsed.data.name,
      folderId: parsed.data.folderId ?? undefined,
      placeholder: parsed.data.placeholder ?? undefined,
      prefillValue: parsed.data.prefillValue ?? undefined,
      options: parsed.data.options ?? undefined,
      requiredField: parsed.data.requiredField,
      sortOrder: parsed.data.sortOrder,
    });
    return NextResponse.json({ success: true, field: updated });
  } catch (err: unknown) {
    if (err instanceof SettingsNotFoundError) return jsonError(404, err.message);
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de mettre à jour le champ',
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
  const permanent = url.searchParams.get('permanent') === 'true';

  if (!id) return jsonError(400, 'ID requis');

  try {
    await deleteCustomField(gate.organizationId, id, permanent);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer le champ',
    );
  }
}
