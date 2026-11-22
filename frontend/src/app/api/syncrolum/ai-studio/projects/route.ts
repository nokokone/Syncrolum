// GET, POST /api/syncrolum/ai-studio/projects
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { analyzePrompt } from '@/lib/syncrolum/ai-studio/engine/analyzer';
import { generateProjectBundle } from '@/lib/syncrolum/ai-studio/engine/generator';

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
    const type = searchParams.get('type');
    const status = searchParams.get('status');

    const [projects, totalCount, publishedCount, draftCount, usages] = await Promise.all([
      prisma.aIStudioProject.findMany({
        where: {
          organizationId: auth.organizationId,
          ...(type ? { type } : {}),
          ...(status ? { status } : {}),
        },
        include: {
          _count: { select: { pages: true, files: true, deployments: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.aIStudioProject.count({ where: { organizationId: auth.organizationId } }),
      prisma.aIStudioProject.count({ where: { organizationId: auth.organizationId, isPublished: true } }),
      prisma.aIStudioProject.count({ where: { organizationId: auth.organizationId, status: 'DRAFT' } }),
      prisma.aIStudioUsage.aggregate({
        where: { organizationId: auth.organizationId },
        _sum: { creditsCharged: true },
      }),
    ]);

    const totalCreditsConsumed = usages._sum.creditsCharged || 0;

    return NextResponse.json({
      projects,
      stats: {
        totalProjects: totalCount,
        publishedProjects: publishedCount,
        draftProjects: draftCount,
        totalCreditsConsumed,
      },
    });
  });
}

const CreateProjectSchema = z.object({
  prompt: z.string().trim().min(3).max(4000),
  type: z.enum(['WEBSITE', 'LANDING_PAGE', 'FUNNEL', 'WEB_APP', 'MEMBERSHIP_PORTAL']).optional(),
  name: z.string().trim().max(100).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Veuillez fournir une description détaillée de votre projet.', 400);
    }

    const { prompt, type, name } = parsed.data;

    // 1. Analyse IA du prompt
    const analysis = await analyzePrompt(prompt, type);
    const projectName = name || analysis.suggestedName;

    // 2. Génération unique du slug
    const baseSlug = slugify(projectName);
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

    // 3. Génération du bundle complet de pages et fichiers
    const bundle = await generateProjectBundle(analysis);

    // 4. Transaction Atomique : Création du projet, pages, fichiers, conversation et log d'usage
    const project = await prisma.$transaction(async (tx) => {
      const proj = await tx.aIStudioProject.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          name: projectName,
          slug: finalSlug,
          type: analysis.projectType,
          status: 'IN_PROGRESS',
          description: analysis.summary,
          promptInitial: prompt,
          designDna: bundle.designDna as any,
          lastGeneratedAt: new Date(),
        },
      });

      // Pages
      for (let i = 0; i < bundle.pages.length; i++) {
        const p = bundle.pages[i];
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

      // Fichiers
      for (const f of bundle.files) {
        await tx.aIStudioFile.create({
          data: {
            projectId: proj.id,
            path: f.path,
            content: f.content,
            fileType: f.fileType,
            sizeBytes: Buffer.byteLength(f.content, 'utf8'),
          },
        });
      }

      // Conversation IA initiale
      const conv = await tx.aIStudioConversation.create({
        data: {
          projectId: proj.id,
          title: `Conception : ${projectName}`,
        },
      });

      // Message utilisateur initial
      await tx.aIStudioMessage.create({
        data: {
          conversationId: conv.id,
          role: 'user',
          content: prompt,
        },
      });

      // Réponse assistante avec structure proposée
      await tx.aIStudioMessage.create({
        data: {
          conversationId: conv.id,
          role: 'assistant',
          content: `J'ai conçu l'architecture initiale pour « ${projectName} » (${analysis.projectType}).\n\nPages générées : ${bundle.pages.map((p) => p.title).join(', ')}.\n\nVous pouvez maintenant tester l'aperçu visuel en direct, demander des ajustements par message (ex: *« Ajoute un formulaire WhatsApp »*) ou éditer le code source.`,
          actionType: 'GENERATE_LAYOUT',
          creditsUsed: analysis.estimatedCredits,
          modelUsed: 'gemini-2.5-flash',
        },
      });

      // Log de consommation des crédits
      await tx.aIStudioUsage.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          projectId: proj.id,
          model: 'gemini-2.5-flash',
          operation: 'GENERATE_INITIAL',
          creditsCharged: analysis.estimatedCredits,
        },
      });

      return proj;
    }, { timeout: 30000, maxWait: 15000 });

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        name: project.name,
        slug: project.slug,
        type: project.type,
      },
    });
  });
}
