export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { ensureDefaultWidgets } from '@/lib/server/reputation/service';

const CreateWidgetSchema = z.object({
  name: z.string().trim().min(1).max(120),
  templateKey: z
    .enum(['CLASSIC_BAR', 'DARK_BAR', 'GRID_CARDS', 'CAROUSEL', 'LIST_FEED'])
    .default('CLASSIC_BAR'),
  configJson: z.record(z.string(), z.unknown()).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let widgets = await prisma.reviewWidget.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    if (widgets.length === 0) {
      widgets = await ensureDefaultWidgets(auth.organizationId);
    }

    // Récupère aussi les avis approuvés pour la prévisualisation dans l'onglet widgets
    const previewReviews = await prisma.testimonial.findMany({
      where: { organizationId: auth.organizationId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      take: 15,
      select: {
        id: true,
        authorName: true,
        authorRole: true,
        rating: true,
        body: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      widgets,
      previewReviews,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateWidgetSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    if (parsed.data.isDefault) {
      await prisma.reviewWidget.updateMany({
        where: { organizationId: auth.organizationId },
        data: { isDefault: false },
      });
    }

    const widget = await prisma.reviewWidget.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        templateKey: parsed.data.templateKey,
        configJson: (parsed.data.configJson as object) || {},
        isDefault: Boolean(parsed.data.isDefault),
      },
    });

    return NextResponse.json({ ok: true, widget }, { status: 201 });
  });
}
