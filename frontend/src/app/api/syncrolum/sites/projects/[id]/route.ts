// GET    /api/syncrolum/sites/projects/[id] — get project with pages
// PATCH  /api/syncrolum/sites/projects/[id] — update project
// DELETE /api/syncrolum/sites/projects/[id] — delete project
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().min(1).max(60).optional(),
  folderId: z.string().trim().nullable().optional(),
  domainId: z.string().trim().nullable().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
  settingsJson: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const project = await prisma.siteProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        folder: { select: { id: true, name: true } },
        domain: { select: { id: true, hostname: true, status: true, sslEnabled: true } },
        pages: {
          orderBy: { order: 'asc' },
          include: {
            pageProducts: {
              include: {
                product: { select: { id: true, title: true, productType: true } },
                price: { select: { id: true, name: true, amount: true, currency: true } },
              },
            },
          },
        },
      },
    });

    if (!project) return jsonError('NOT_FOUND', 404);

    return NextResponse.json({ project });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const existing = await prisma.siteProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const data: Prisma.SiteProjectUpdateInput = pickDefined({
      name: parsed.data.name,
      slug: parsed.data.slug,
      status: parsed.data.status,
      folder:
        parsed.data.folderId !== undefined
          ? parsed.data.folderId
            ? { connect: { id: parsed.data.folderId } }
            : { disconnect: true }
          : undefined,
      domain:
        parsed.data.domainId !== undefined
          ? parsed.data.domainId
            ? { connect: { id: parsed.data.domainId } }
            : { disconnect: true }
          : undefined,
      settingsJson: parsed.data.settingsJson as Prisma.InputJsonValue | undefined,
    });

    const updated = await prisma.siteProject.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, project: updated });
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

    const existing = await prisma.siteProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.siteProject.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  });
}
