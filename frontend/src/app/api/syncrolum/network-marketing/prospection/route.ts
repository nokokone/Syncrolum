// V22 — Prospection IA : liste des templates disponibles pour cette org
// MLM. Les templates sont globaux, filtrables côté client par segment,
// pain point, langue et canal. Pas de LLM — substitution déterministe
// côté serveur dans /prospection/generate.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg } from '../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const templates = await prisma.mlmProspectionTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ scoreHint: 'desc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        code: true,
        title: true,
        segment: true,
        painPoint: true,
        channel: true,
        language: true,
        scoreHint: true,
        placeholders: true,
      },
    });

    return NextResponse.json({ ok: true, templates });
  });
}
