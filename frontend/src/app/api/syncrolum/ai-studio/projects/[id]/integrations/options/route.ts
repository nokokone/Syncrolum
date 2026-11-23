export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: projectId } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable ou accès refusé.', 404);
    }

    const orgId = auth.organizationId;

    const [contacts, pipelines, products, workflows, courses, paymentConfigs] =
      await Promise.all([
        prisma.contact.findMany({
          where: { organizationId: orgId },
          select: { tags: true },
          take: 100,
        }),
        prisma.pipeline.findMany({
          where: { organizationId: orgId },
          select: {
            id: true,
            name: true,
            stages: {
              select: { id: true, name: true, position: true },
              orderBy: { position: 'asc' },
            },
          },
        }),
        prisma.catalogProduct.findMany({
          where: { organizationId: orgId },
          select: {
            id: true,
            title: true,
            descriptionHtml: true,
            prices: {
              select: { id: true, name: true, amount: true, currency: true },
              take: 1,
            },
          },
          take: 50,
        }),
        prisma.automationWorkflow.findMany({
          where: { organizationId: orgId, status: { in: ['ACTIVE', 'PUBLISHED'] } },
          select: { id: true, name: true, status: true },
          take: 50,
        }),
        prisma.course.findMany({
          where: { organizationId: orgId },
          select: { id: true, title: true },
          take: 20,
        }),
        prisma.paymentProviderConfig.findMany({
          where: { organizationId: orgId, isEnabled: true },
          select: { id: true, provider: true, mode: true, isDefault: true },
        }),
      ]);

    const uniqueTags = Array.from(new Set(contacts.flatMap((c) => c.tags || [])));

    return NextResponse.json({
      ok: true,
      options: {
        crmTags: uniqueTags.map((t) => ({ id: t, name: t })),
        pipelines,
        products: products.map((p) => ({
          id: p.id,
          name: p.title,
          amount: p.prices[0]?.amount || 0,
          currency: p.prices[0]?.currency || 'XOF',
        })),
        workflows,
        communities: courses.map((c) => ({ id: c.id, name: c.title })),
        paymentGateways: paymentConfigs,
      },
    });
  });
}
