// POST /api/syncrolum/sites/pages — create new page/step in project
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { createDefaultHeroSection } from '@/lib/syncrolum/sites/templates';

const CreateBody = z.object({
  projectId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
  path: z.string().trim().max(120).optional(),
  order: z.number().int().min(0).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const project = await prisma.siteProject.findFirst({
      where: { id: parsed.data.projectId, organizationId: auth.organizationId },
    });
    if (!project) return jsonError('PROJECT_NOT_FOUND', 404);

    const highest = await prisma.sitePage.findFirst({
      where: { projectId: project.id },
      orderBy: { order: 'desc' },
      select: { order: true },
    });
    const nextOrder = parsed.data.order ?? (highest?.order ?? -1) + 1;

    const slug = (parsed.data.path || parsed.data.name)
      .toLowerCase()
      .replace(/^\//, '')
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60);

    const initialContent = [createDefaultHeroSection()];

    const page = await prisma.sitePage.create({
      data: {
        organizationId: auth.organizationId,
        projectId: project.id,
        name: parsed.data.name,
        path: `/${slug}`,
        slug,
        order: nextOrder,
        isPublished: true,
        contentJson: initialContent as unknown as Prisma.InputJsonValue,
        variationContentJson: initialContent as unknown as Prisma.InputJsonValue,
        seoMetaJson: { title: parsed.data.name } as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ ok: true, page }, { status: 201 });
  });
}
