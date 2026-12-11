// GET /api/public/ai-studio/[slug] — Public Delivery API for Deployed AI Projects
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const pageSlug = searchParams.get('page') || 'accueil';
  const format = searchParams.get('format') || 'html';

  // 1. Recherche du projet publié
  const project = await prisma.aIStudioProject.findFirst({
    where: {
      slug,
      isPublished: true,
      status: 'PUBLISHED',
    },
    include: {
      pages: { orderBy: { order: 'asc' } },
      files: true,
      deployments: { where: { status: 'ACTIVE' }, orderBy: { deployedAt: 'desc' }, take: 1 },
    },
  });

  if (!project) {
    return new NextResponse('Site ou tunnel introuvable ou non publié.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  // 2. Trouver la page demandée ou la page d'accueil
  const targetPage =
    project.pages.find((p) => p.slug === pageSlug) ||
    project.pages.find((p) => p.isHomePage) ||
    project.pages[0];

  // 3. Fichier HTML principal
  const htmlFile =
    project.files.find((f) => f.path === `${targetPage?.slug || 'index'}.html`) ||
    project.files.find((f) => f.path === 'index.html');

  const content = htmlFile?.content || '<html><body><h1>Bienvenue</h1></body></html>';

  // 4. Si format JSON demandé par le composant client Next.js
  if (format === 'json') {
    return NextResponse.json({
      project: {
        id: project.id,
        name: project.name,
        slug: project.slug,
        type: project.type,
      },
      page: targetPage,
      allPages: project.pages.map((p) => ({
        title: p.title,
        slug: p.slug,
        isHomePage: p.isHomePage,
      })),
      htmlContent: content,
    });
  }

  // 5. Retour HTML direct pour le visiteur
  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'index, follow',
      'Cache-Control': 'public, max-age=60, s-maxage=300',
    },
  });
}
