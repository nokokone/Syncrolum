export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../../../_helpers';
import { syncSocialListeningTopic } from '@/lib/syncrolum/social/sentiment-analyzer';
import { incrementSocialSearchQuota } from '@/lib/syncrolum/social/quota';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    // Quota check
    const quota = await incrementSocialSearchQuota(auth.organizationId);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: 'QUOTA_EXCEEDED',
          message: 'Quota journalier de 100 recherches/synchronisations atteint.',
          quota,
        },
        { status: 429 },
      );
    }

    try {
      const result = await syncSocialListeningTopic(id, auth.organizationId);
      return NextResponse.json({ ok: true, result, quota });
    } catch (err) {
      return NextResponse.json(
        {
          error: 'SYNC_FAILED',
          message: err instanceof Error ? err.message : 'Échec de la synchronisation',
        },
        { status: 500 },
      );
    }
  });
}
