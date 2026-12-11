// GET, PATCH, DELETE /api/syncrolum/ai-studio/projects/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        pages: { orderBy: { order: 'asc' } },
        files: { orderBy: { path: 'asc' } },
        conversations: {
          include: {
            messages: { orderBy: { createdAt: 'asc' } },
          },
          take: 1,
        },
        deployments: { orderBy: { deployedAt: 'desc' }, take: 5 },
        integrations: { orderBy: { createdAt: 'desc' } },
        versions: { orderBy: { versionNumber: 'desc' }, take: 10 },
      },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    return NextResponse.json({ project });
  });
}

const UpdateProjectSchema = z.object({
  name: z.string().trim().max(100).optional(),
  status: z
    .enum(['DRAFT', 'IN_PROGRESS', 'READY', 'READY_TO_PUBLISH', 'PUBLISHED', 'ARCHIVED'])
    .optional(),
  type: z.string().optional(),
  projectType: z.string().optional(),
  description: z.string().optional(),
  designDna: z.any().optional(),
  designDnaJson: z.any().optional(),
  settingsJson: z.any().optional(),
  customDomain: z.string().trim().optional(),
  publishedUrl: z.string().trim().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Données de mise à jour invalides.', 400);
    }

    const existing = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('Projet introuvable.', 404);
    }

    const effectiveDesignDna = parsed.data.designDna ?? parsed.data.designDnaJson;
    const effectiveType = parsed.data.type ?? parsed.data.projectType;

    const updated = await prisma.aIStudioProject.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(effectiveType ? { type: effectiveType, projectType: effectiveType } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(effectiveDesignDna
          ? { designDna: effectiveDesignDna, designDnaJson: effectiveDesignDna }
          : {}),
        ...(parsed.data.settingsJson ? { settingsJson: parsed.data.settingsJson } : {}),
        ...(parsed.data.customDomain !== undefined
          ? { customDomain: parsed.data.customDomain }
          : {}),
        ...(parsed.data.publishedUrl !== undefined
          ? { publishedUrl: parsed.data.publishedUrl }
          : {}),
      },
    });

    return NextResponse.json({ success: true, project: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('Projet introuvable.', 404);
    }

    await prisma.aIStudioProject.delete({ where: { id } });

    return NextResponse.json({ success: true });
  });
}
