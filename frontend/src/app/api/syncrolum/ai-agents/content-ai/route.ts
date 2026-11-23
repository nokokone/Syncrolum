export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const createLogSchema = z.object({
  kind: z.enum(['TEXT', 'IMAGE']),
  sourceModule: z.enum([
    'SOCIAL_PLANNER',
    'BLOG',
    'FUNNEL',
    'WEBSITE',
    'EMAIL',
    'CONVERSATION',
    'MEDIA_LIBRARY',
  ]),
  promptSummary: z.string().trim().min(1),
  outputPreview: z.string().optional().nullable(),
  tokensOrVariations: z.number().int().nonnegative().default(1),
  costXof: z.number().nonnegative().optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get('kind');
  const sourceModule = searchParams.get('sourceModule');

  const whereClause = {
    organizationId: gate.organizationId,
    ...(kind ? { kind } : {}),
    ...(sourceModule && sourceModule !== 'ALL' ? { sourceModule } : {}),
  };

  const [items, totalCount, totalCostAgg] = await Promise.all([
    prisma.aiContentGenerationLog.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.aiContentGenerationLog.count({ where: whereClause }),
    prisma.aiContentGenerationLog.aggregate({
      where: whereClause,
      _sum: { costXof: true, tokensOrVariations: true },
    }),
  ]);

  const totalCostXof = totalCostAgg._sum.costXof || 0;
  const avgPerDay = (totalCount / 30).toFixed(1);

  return NextResponse.json({
    ok: true,
    items,
    stats: {
      totalCount,
      totalCostXof: Math.round(totalCostXof),
      avgPerDay: Number(avgPerDay),
      totalTokensOrImages: totalCostAgg._sum.tokensOrVariations || 0,
    },
  });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = createLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { kind, sourceModule, promptSummary, outputPreview, tokensOrVariations } = parsed.data;

  // Calcul du coût indicatif en XOF (ex: 2.5 XOF par 100 tokens de texte, ou 150 XOF par image)
  const costXof =
    parsed.data.costXof ??
    (kind === 'IMAGE' ? tokensOrVariations * 150 : Math.max(10, tokensOrVariations * 0.05));

  const log = await prisma.aiContentGenerationLog.create({
    data: {
      organizationId: gate.organizationId,
      kind,
      sourceModule,
      promptSummary,
      outputPreview: outputPreview ?? null,
      tokensOrVariations,
      costXof,
    },
  });

  return NextResponse.json({ ok: true, log }, { status: 201 });
}
