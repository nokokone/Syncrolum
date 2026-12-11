// GET, POST /api/syncrolum/ai-studio/projects
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { checkTenantQuota } from '@/lib/ai-studio/governance/quota-enforcer';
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
    const type = searchParams.get('type') || searchParams.get('projectType');
    const status = searchParams.get('status');
    const search = searchParams.get('search') || searchParams.get('q');

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [projects, totalCount, publishedCount, draftCount, totalPages, monthlyUsage] =
      await Promise.all([
        prisma.aIStudioProject.findMany({
          where: {
            organizationId: auth.organizationId,
            ...(type ? { OR: [{ type }, { projectType: type }] } : {}),
            ...(status ? { status } : {}),
            ...(search
              ? {
                  OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { slug: { contains: search, mode: 'insensitive' } },
                    { description: { contains: search, mode: 'insensitive' } },
                  ],
                }
              : {}),
          },
          include: {
            _count: { select: { pages: true, files: true, deployments: true } },
          },
          orderBy: { updatedAt: 'desc' },
        }),
        prisma.aIStudioProject.count({ where: { organizationId: auth.organizationId } }),
        prisma.aIStudioProject.count({
          where: {
            organizationId: auth.organizationId,
            OR: [{ status: 'PUBLISHED' }, { isPublished: true }],
          },
        }),
        prisma.aIStudioProject.count({
          where: { organizationId: auth.organizationId, status: 'DRAFT' },
        }),
        prisma.aIStudioPage.count({
          where: { project: { organizationId: auth.organizationId } },
        }),
        prisma.aIStudioUsage.aggregate({
          where: {
            organizationId: auth.organizationId,
            createdAt: { gte: startOfMonth },
          },
          _sum: { creditsCharged: true },
        }),
      ]);

    const monthlyCreditsUsed = monthlyUsage._sum.creditsCharged || 0;

    return NextResponse.json({
      projects,
      stats: {
        totalProjects: totalCount,
        publishedCount,
        draftCount,
        totalPages,
        monthlyCreditsUsed,
        // Alias de compatibilité
        publishedProjects: publishedCount,
        draftProjects: draftCount,
        totalCreditsConsumed: monthlyCreditsUsed,
      },
    });
  });
}

const CreateProjectSchema = z.object({
  prompt: z.string().trim().max(4000).optional(),
  type: z
    .enum([
      'WEBSITE',
      'LANDING_PAGE',
      'FUNNEL',
      'WEB_APP',
      'INTERNAL_TOOL',
      'WIDGET',
      'MEMBERSHIP_PORTAL',
      'STORE',
      'MEMBERSHIP',
    ])
    .optional(),
  projectType: z.string().optional(),
  name: z.string().trim().max(100).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => ({}));
    const parsed = CreateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Veuillez fournir une description ou un nom pour votre projet.', 400);
    }

    const { prompt: rawPrompt, type, projectType, name } = parsed.data;
    const chosenType = (type || projectType || 'WEBSITE') as any;
    const prompt = rawPrompt || `Nouveau projet ${chosenType} créé dans Syncrolum AI Studio`;

    // 0. Vérification stricte des quotas & gouvernance AI Studio
    const quotaCheck = await checkTenantQuota({
      organizationId: auth.organizationId,
      action: 'PROJECT_CREATE',
      estimatedCredits: 5,
    });
    if (!quotaCheck.allowed) {
      return jsonError(
        quotaCheck.errorCode || 'QUOTA_EXCEEDED',
        quotaCheck.errorCode === 'TENANT_SUSPENDED' ? 403 : 402,
        quotaCheck.reason || 'Quota de projets ou de crédits AI Studio dépassé.',
      );
    }

    // 1. Analyse IA du prompt
    const analysis = await analyzePrompt(prompt, chosenType);
    const projectName = name || analysis.suggestedName || `Mon Projet ${chosenType}`;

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
    const project = await prisma.$transaction(
      async (tx) => {
        const proj = await tx.aIStudioProject.create({
          data: {
            organizationId: auth.organizationId,
            userId: auth.userId,
            createdByUserId: auth.userId,
            name: projectName,
            slug: finalSlug,
            type: analysis.projectType,
            projectType: analysis.projectType,
            status: 'IN_PROGRESS',
            description: analysis.summary,
            promptInitial: prompt,
            designDna: bundle.designDna as any,
            designDnaJson: bundle.designDna as any,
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
              organizationId: auth.organizationId,
              title: p.title,
              slug: p.slug,
              path: p.slug === 'home' || p.isHomePage ? '/' : `/${p.slug}`,
              order: i,
              isHomePage: p.isHomePage,
              layoutTreeJson: p.layoutTree as any,
              contentJson: p.layoutTree as any,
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
              organizationId: auth.organizationId,
              path: f.path,
              filePath: f.path,
              language: f.fileType,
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
      },
      { timeout: 30000, maxWait: 15000 },
    );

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
