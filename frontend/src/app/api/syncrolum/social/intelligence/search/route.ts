export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { incrementSocialSearchQuota } from '@/lib/syncrolum/social/quota';
import { analyzeTopicKeyword } from '@/lib/syncrolum/social/topic-analyzer';

const SearchSchema = z.object({
  query: z.string().trim().min(2).max(100),
  networks: z.array(z.string()).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
    }

    const parsed = SearchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_ERROR', 400, 'Requête invalide');
    }

    // 1. Quota Redis (100 recherches / jour / organisation)
    const quota = await incrementSocialSearchQuota(auth.organizationId);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: 'QUOTA_EXCEEDED',
          message: 'Limite quotidienne de 100 recherches atteinte pour votre organisation.',
          searchesToday: quota.usedToday,
          dailyLimit: quota.limit,
        },
        { status: 429 },
      );
    }

    // 2. Analyse via TopicAnalyzer (Google News + Gemini Flash)
    const insights = await analyzeTopicKeyword({
      title: parsed.data.query,
      ...(parsed.data.networks ? { networks: parsed.data.networks } : {}),
      organizationId: auth.organizationId,
    });

    return NextResponse.json({
      ok: true,
      query: parsed.data.query,
      insights,
      searchesToday: quota.usedToday,
      dailyLimit: quota.limit,
    });
  });
}
