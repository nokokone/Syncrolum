// GET, POST, PATCH, DELETE /api/superadmin/ai-studio/templates
/* eslint-disable @typescript-eslint/no-explicit-any -- Prisma Json columns typed as any in generated client. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSuperadmin } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { prisma } from '@/lib/server/prisma';
import { OFFICIAL_AI_STUDIO_TEMPLATES } from '@/lib/ai-studio/templates/official-templates-seed';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    // Récupérer les templates officiels de la base
    const dbTemplates = await prisma.aIStudioTemplate.findMany({
      where: { isOfficial: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      dbTemplates,
      seedCatalogCount: OFFICIAL_AI_STUDIO_TEMPLATES.length,
    });
  });
}

const CreateOfficialTemplateSchema = z.object({
  title: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100),
  category: z.string().default('BUSINESS'),
  type: z.string().default('WEBSITE'),
  description: z.string().trim().max(500),
  designDna: z.record(z.string(), z.unknown()).optional(),
  pages: z.array(z.unknown()).default([]),
  files: z.array(z.unknown()).default([]),
  isFeatured: z.boolean().default(false),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Fix E-03b : CSRF double-submit obligatoire sur mutation superadmin.
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateOfficialTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de modèle invalides', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const { title, slug, category, type, description, designDna, pages, files, isFeatured } =
      parsed.data;

    const template = await prisma.aIStudioTemplate.create({
      data: {
        title,
        name: title,
        slug,
        category: category.toUpperCase(),
        type: type.toUpperCase(),
        description,
        designDna: (designDna || {}) as any,
        pagesJson: pages as any,
        filesJson: files as any,
        isOfficial: true,
        isFeatured,
      },
    });

    return NextResponse.json({ success: true, template });
  });
}

const UpdateOfficialTemplateSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(2).max(100).optional(),
  category: z.string().optional(),
  description: z.string().trim().max(500).optional(),
  isFeatured: z.boolean().optional(),
});

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Fix E-03b : CSRF double-submit obligatoire sur mutation superadmin.
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateOfficialTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de mise à jour invalides', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const { id, ...updates } = parsed.data;

    const updated = await prisma.aIStudioTemplate.update({
      where: { id },
      data: {
        ...(updates.title ? { title: updates.title, name: updates.title } : {}),
        ...(updates.category ? { category: updates.category.toUpperCase() } : {}),
        ...(updates.description ? { description: updates.description } : {}),
        ...(updates.isFeatured !== undefined ? { isFeatured: updates.isFeatured } : {}),
      },
    });

    return NextResponse.json({ success: true, template: updated });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Fix E-03b : CSRF double-submit obligatoire sur mutation superadmin.
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Identifiant requis' }, { status: 400 });
    }

    await prisma.aIStudioTemplate.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  });
}
