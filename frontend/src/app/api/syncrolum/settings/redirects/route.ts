export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listUrlRedirects,
  createUrlRedirect,
  deleteUrlRedirect,
  checkUserIsAdmin,
} from '@/lib/server/settings/service';

const CreateSchema = z.object({
  domainId: z.string().optional().nullable(),
  sourcePath: z.string().trim().min(1, 'Chemin source requis').max(200),
  targetUrl: z.string().trim().min(1, 'URL de destination requise').max(500),
  statusCode: z.number().int().optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const redirects = await listUrlRedirects(gate.organizationId);
    return NextResponse.json({ redirects });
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
    const redirect = await createUrlRedirect(gate.organizationId, {
      ...parsed.data,
      domainId: parsed.data.domainId ?? undefined,
    });
    return NextResponse.json({ success: true, redirect }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de créer la redirection',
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
    await deleteUrlRedirect(gate.organizationId, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer la redirection',
    );
  }
}
