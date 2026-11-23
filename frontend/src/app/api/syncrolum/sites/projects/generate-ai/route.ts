// POST /api/syncrolum/sites/projects/generate-ai — Funnel AI Generator
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { generateFunnelAiStructure } from '@/lib/syncrolum/sites/templates';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const GenerateBody = z.object({
  businessName: z.string().trim().min(1).max(100),
  industry: z.string().trim().min(1).max(100),
  goal: z.string().trim().min(1).max(200),
  kind: z.enum(['FUNNEL', 'WEBSITE', 'STORE']).default('FUNNEL'),
  folderId: z.string().trim().nullable().optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = GenerateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    // Generate unique slug
    const baseSlug = slugify(d.businessName) || 'funnel-ai';
    let slug = baseSlug;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.siteProject.findFirst({
        where: { organizationId: auth.organizationId, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${baseSlug}-${i + 2}`;
    }

    // Generate the 3-step high-converting pages tree
    const generatedPages = generateFunnelAiStructure({
      businessName: d.businessName,
      industry: d.industry,
      goal: d.goal,
      kind: d.kind,
    });

    const project = await prisma.$transaction(async (tx) => {
      const p = await tx.siteProject.create({
        data: {
          organizationId: auth.organizationId,
          name: `${d.businessName} — Tunnel ${d.industry}`,
          slug,
          kind: d.kind,
          folderId: d.folderId ?? null,
          status: 'DRAFT',
          settingsJson: {
            aiGenerated: true,
            promptIndustry: d.industry,
            promptGoal: d.goal,
          },
        },
      });

      for (const page of generatedPages) {
        await tx.sitePage.create({
          data: {
            projectId: p.id,
            organizationId: auth.organizationId,
            name: page.name,
            path: page.path,
            slug: page.slug,
            title: page.name,
            order: page.order,
            contentJson: page.contentJson as unknown as Prisma.InputJsonValue,
            seoMetaJson: page.seoMetaJson as unknown as Prisma.InputJsonValue,
            isPublished: false,
          },
        });
      }

      return p;
    });

    return NextResponse.json({ ok: true, project }, { status: 201 });
  });
}
