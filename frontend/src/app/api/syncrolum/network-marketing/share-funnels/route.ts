// V20 — Share Funnels : liste des templates "Prêts à Cloner"
// disponibles pour cette organisation MLM. Les templates sont globaux
// (non liés à une org) : chaque Leader peut en cloner un dans son propre
// espace via POST /share-funnels/clone.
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

    const templates = await prisma.shareFunnelTemplate.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        pack: true,
        segment: true,
        funnelType: true,
        stepsJson: true,
        whatsappScript: true,
        cloneCount: true,
      },
    });

    return NextResponse.json({ ok: true, templates });
  });
}
