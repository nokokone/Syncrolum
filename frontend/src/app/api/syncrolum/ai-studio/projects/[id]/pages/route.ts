// POST /api/syncrolum/ai-studio/projects/[id]/pages — Création d'une nouvelle page
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';

const CreatePageSchema = z.object({
  title: z.string().trim().min(1).max(100),
  path: z.string().trim().min(1).max(100).optional(),
  slug: z.string().trim().optional(),
  contentJson: z.record(z.string(), z.any()).optional(),
  seoMetaJson: z.record(z.string(), z.any()).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = CreatePageSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Données de page invalides. Le titre est requis.', 400);
    }

    // 1. Vérifier l'appartenance du projet
    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { pages: { orderBy: { order: 'asc' } } },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    const title = parsed.data.title;
    const slug =
      parsed.data.slug ||
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') ||
      `page-${Date.now()}`;

    const path = parsed.data.path || `/${slug}`;
    const nextOrder =
      project.pages.length > 0 ? Math.max(...project.pages.map((p) => p.order)) + 1 : 0;

    // Structure de départ avec section Hero par défaut si non fournie
    const initialSections = [
      {
        id: `hero-${Date.now()}`,
        type: 'hero',
        title,
        tagline: 'Nouvelle page',
        description: 'Personnalisez cette section à l’aide du Visual Builder ou du Copilote IA.',
        contentJson: {
          ctaPrimaryText: 'Action Principale',
          ctaPrimaryUrl: '#',
        },
      },
    ];

    const contentJson = parsed.data.contentJson || { sections: initialSections };
    const layoutTreeJson = { version: '1.0', nodes: initialSections };

    const newPage = await prisma.aIStudioPage.create({
      data: {
        projectId: project.id,
        organizationId: auth.organizationId,
        title,
        slug,
        path,
        order: nextOrder,
        isHomePage: project.pages.length === 0,
        layoutTreeJson: layoutTreeJson as any,
        contentJson: contentJson as any,
        seoTitle: `${title} • ${project.name}`,
        seoDescription: `Page ${title} de ${project.name}`,
        seoMetaJson: (parsed.data.seoMetaJson || { title, description: `Page ${title}` }) as any,
      },
    });

    // Mettre à jour l'horodatage du projet
    await prisma.aIStudioProject.update({
      where: { id: project.id },
      data: { updatedAt: new Date() },
    });

    // Snapshot version automatique
    await VersionManager.createVersionSnapshot(project.id, {
      commitMessage: `Création de la page « ${title} » (${path})`,
      createdBy: 'Visual Builder',
    });

    // Recharger le projet mis à jour
    const updatedProject = await prisma.aIStudioProject.findUnique({
      where: { id: project.id },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
        versions: { orderBy: { versionNumber: 'desc' }, take: 10 },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Page « ${title} » ajoutée avec succès.`,
      page: newPage,
      project: updatedProject,
    });
  });
}
