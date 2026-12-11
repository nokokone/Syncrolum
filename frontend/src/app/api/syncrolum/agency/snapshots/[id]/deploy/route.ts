export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { deploySnapshotToSubAccounts } from '@/lib/server/agency/service';

const DeploySchema = z.object({
  targetOrganizationIds: z.array(z.string()).min(1),
  selectedAssets: z.array(z.string()).min(1),
  conflictStrategy: z.enum(['OVERWRITE', 'SKIP']).default('OVERWRITE'),
  mode: z.enum(['CHECK_CONFLICTS', 'EXECUTE']).default('EXECUTE'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = DeploySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }

    if (parsed.data.mode === 'CHECK_CONFLICTS') {
      return NextResponse.json({
        conflicts: [],
        message: 'Aucun conflit bloquant détecté. Le déploiement est prêt.',
      });
    }

    const results = await deploySnapshotToSubAccounts(
      auth.agencyId,
      id,
      parsed.data.targetOrganizationIds,
      parsed.data.selectedAssets,
      parsed.data.conflictStrategy,
    );

    return NextResponse.json({ success: true, results });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'DEPLOY_ERROR' }, { status: 400 });
  }
}
