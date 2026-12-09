export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { deleteRegulatoryBundle } from '@/lib/server/phone/service';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  try {
    const result = await deleteRegulatoryBundle(auth.organizationId, id);
    return NextResponse.json(result);
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la suppression du dossier réglementaire',
      500,
    );
  }
}
