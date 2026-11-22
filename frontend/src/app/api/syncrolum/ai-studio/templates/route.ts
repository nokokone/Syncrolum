// GET, POST /api/syncrolum/ai-studio/templates
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { AI_STUDIO_TEMPLATES_CATALOG } from '@/lib/syncrolum/ai-studio/templates/catalog';
import { compileLayoutTreeToHtml } from '@/lib/syncrolum/ai-studio/engine/generator';
import { healAndSanitizeBundle } from '@/lib/syncrolum/ai-studio/engine/code-healing';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search')?.toLowerCase() || '';

    // Filtrage du catalogue système
    let list = AI_STUDIO_TEMPLATES_CATALOG;
    if (category && category !== 'ALL') {
      list = list.filter((t) => t.category === category);
    }
    if (search) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(search) ||
          t.niche.toLowerCase().includes(search) ||
          t.description.toLowerCase().includes(search) ||
          t.tags.some((tag) => tag.toLowerCase().includes(search)),
      );
    }

    return NextResponse.json({
      templates: list,
      totalCount: list.length,
      categories: ['ALL', 'AGENCY', 'MLM', 'ECOMMERCE', 'EDUCATION', 'SAAS', 'EVENTS'],
    });
  });
}

const ApplyTemplateSchema = z.object({
  templateId: z.string().min(1),
  projectName: z.string().trim().max(100).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = ApplyTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Veuillez sélectionner un modèle valide.', 400);
    }

    const { templateId, projectName } = parsed.data;

    // 1. Chercher le template dans le catalogue
    const template = AI_STUDIO_TEMPLATES_CATALOG.find((t) => t.id === templateId);
    if (!template) {
      return jsonError('Modèle introuvable.', 404);
    }

    const finalName = projectName || template.name;
    const baseSlug = slugify(finalName);
    let finalSlug = baseSlug;
    let counter = 1;
    while (
      await prisma.aIStudioProject.findUnique({
        where: {
          organizationId_slug: {
            organizationId: auth.organizationId,
            slug: finalSlug,
          },
        },
      })
    ) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    // 2. Transaction de création du projet à partir du template
    const createdProject = await prisma.$transaction(async (tx) => {
      const proj = await tx.aIStudioProject.create({
        data: {
          organizationId: auth.organizationId,
          name: finalName,
          slug: finalSlug,
          type: template.projectType,
          designDna: template.designDna as any,
          status: 'DRAFT',
          promptInitial: `Instancié depuis le modèle système : ${template.name}`,
        },
      });

      // Pages
      for (let i = 0; i < template.pages.length; i++) {
        const p = template.pages[i];
        if (!p) continue;
        await tx.aIStudioPage.create({
          data: {
            projectId: proj.id,
            title: p.title,
            slug: p.slug,
            order: i,
            isHomePage: p.isHomePage,
            layoutTreeJson: p.layoutTree as any,
            seoTitle: p.seoTitle || null,
            seoDescription: p.seoDescription || null,
          },
        });
      }

      // Fichiers compilés initiaux
      const homePage = template.pages.find((p) => p.isHomePage) || template.pages[0];
      const bundle = homePage
        ? compileLayoutTreeToHtml(homePage.layoutTree, template.designDna)
        : { html: '<html><body></body></html>', css: '', js: '' };
      const healed = healAndSanitizeBundle(bundle.html);

      await tx.aIStudioFile.create({
        data: {
          projectId: proj.id,
          path: 'index.html',
          content: healed.html,
          fileType: 'html',
          sizeBytes: healed.html.length,
        },
      });

      // Conversation initiale
      const conv = await tx.aIStudioConversation.create({
        data: {
          projectId: proj.id,
          title: finalName,
        },
      });

      await tx.aIStudioMessage.create({
        data: {
          conversationId: conv.id,
          role: 'system',
          content: `Projet créé avec succès à partir du modèle « ${template.name} » (${template.niche}).`,
        },
      });

      return proj;
    }, { timeout: 30000, maxWait: 15000 });

    return NextResponse.json({
      success: true,
      projectId: createdProject.id,
      slug: createdProject.slug,
      message: `Projet créé avec succès depuis le modèle ${template.name}.`,
    });
  });
}
