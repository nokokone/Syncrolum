export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { copyStaffPermissions, checkUserIsAdmin } from '@/lib/server/settings/service';

const BodySchema = z.object({
  sourceMemberId: z.string().min(1, 'Membre source requis'),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  const { id: targetMemberId } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const updated = await copyStaffPermissions(
      gate.organizationId,
      targetMemberId,
      parsed.data.sourceMemberId,
    );
    return NextResponse.json({ success: true, member: updated });
  } catch (err: unknown) {
    return jsonError(
      400,
      (err instanceof Error ? err.message : undefined) || 'Impossible de copier les permissions',
    );
  }
}
