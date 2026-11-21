export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { compileEmailDesign } from '@/lib/syncrolum/email/design-compiler';

const UpdateTemplateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  folderId: z.string().optional().nullable(),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  editorMode: z.enum(['DESIGN', 'CODE']).optional(),
  designJson: z.record(z.string(), z.unknown()).optional().nullable(),
  htmlContent: z.string().optional().nullable(),
  isFavorite: z.boolean().optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const template = await prisma.emailTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { folder: { select: { id: true, name: true } } },
    });

    if (!template) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ template });
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.emailTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateTemplateSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { name, folderId, category, tags, editorMode, designJson, htmlContent, isFavorite } =
      parsed.data;

    let finalHtml = htmlContent !== undefined ? htmlContent : existing.htmlContent;
    if (editorMode === 'DESIGN' && designJson) {
      finalHtml = compileEmailDesign(
        designJson as unknown as Parameters<typeof compileEmailDesign>[0],
      );
    }

    const updated = await prisma.emailTemplate.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(folderId !== undefined
          ? folderId
            ? { folder: { connect: { id: folderId } } }
            : { folder: { disconnect: true } }
          : {}),
        ...(category ? { category } : {}),
        ...(Array.isArray(tags) ? { tags } : {}),
        ...(editorMode ? { editorMode } : {}),
        ...(designJson !== undefined
          ? { designJson: designJson ? JSON.parse(JSON.stringify(designJson)) : null }
          : {}),
        ...(finalHtml ? { htmlContent: finalHtml } : {}),
        ...(typeof isFavorite === 'boolean' ? { isFavorite } : {}),
      },
    });

    return NextResponse.json({ template: updated });
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.emailTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.emailTemplate.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
