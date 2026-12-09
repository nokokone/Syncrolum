export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { verifyCustomDomain, checkUserIsAdmin } from '@/lib/server/settings/service';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  const { id } = await params;
  try {
    const domain = await verifyCustomDomain(gate.organizationId, id);
    return NextResponse.json({ success: true, domain });
  } catch (err: unknown) {
    return jsonError(
      400,
      (err instanceof Error ? err.message : undefined) || 'Échec de la vérification DNS',
    );
  }
}
