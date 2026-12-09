export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';
import { runPreflightCheck } from '@/lib/ai-studio/deployment-engine';

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    try {
      const auth = await requireUserAndOrg(req, { needCsrf: true });
      if (auth instanceof NextResponse) {
        return auth;
      }

      const { id: projectId } = await props.params;

      const project = await prisma.aIStudioProject.findFirst({
        where: {
          id: projectId,
          organizationId: auth.organizationId,
        },
        include: {
          pages: {
            orderBy: { order: 'asc' },
          },
          files: {
            orderBy: { path: 'asc' },
          },
          integrations: {
            where: { enabled: true },
          },
        },
      });

      if (!project) {
        return jsonError('Projet introuvable', 404);
      }

      const preflight = runPreflightCheck({
        id: project.id,
        name: project.name,
        slug: project.slug,
        type: project.type,
        pages: project.pages.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          path: p.path,
          isHomePage: p.isHomePage,
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          layoutTreeJson: p.layoutTreeJson,
          customCss: p.customCss,
        })),
        files: project.files.map((f) => ({
          path: f.path,
          content: f.content,
          fileType: f.fileType,
        })),
        integrations: project.integrations.map((i) => ({
          provider: i.provider,
          isEnabled: i.enabled,
          status: i.status,
        })),
      });

      return NextResponse.json({
        success: true,
        preflight,
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) ||
          'Erreur lors du contrôle pré-publication',
        500,
      );
    }
  });
}
