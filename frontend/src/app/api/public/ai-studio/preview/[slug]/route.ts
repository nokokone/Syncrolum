export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { SandboxBundler } from '@/lib/ai-studio/creation-engine/sandbox-bundler';

export async function GET(req: NextRequest, props: { params: Promise<{ slug: string }> }) {
  try {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) {
      return new NextResponse(
        'Accès refusé. Veuillez vous connecter à Syncrolum pour prévisualiser ce projet.',
        {
          status: 401,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        },
      );
    }

    const { slug } = await props.params;

    const project = await prisma.aIStudioProject.findFirst({
      where: {
        organizationId: auth.organizationId,
        OR: [{ id: slug }, { slug }],
      },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
        integrations: { where: { enabled: true } },
      },
    });

    if (!project) {
      return new NextResponse('Projet introuvable', { status: 404 });
    }

    const htmlDoc = SandboxBundler.bundle({
      pages: project.pages,
      files: project.files,
      designDna: project.designDna as any,
      previewMode: 'standalone',
      projectId: project.id,
      integrations: project.integrations.map((i) => ({
        provider: i.provider,
        enabled: i.enabled,
        configJson: i.configJson,
      })),
    });

    return new NextResponse(htmlDoc, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (err: any) {
    return new NextResponse(`Erreur d'aperçu : ${err.message}`, { status: 500 });
  }
}
