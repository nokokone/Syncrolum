export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const CreateFolderSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export async function GET(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const folders = await prisma.emailTemplateFolder.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { templates: true },
        },
      },
    });

    return NextResponse.json({ folders });
  });
}

export async function POST(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateFolderSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const folder = await prisma.emailTemplateFolder.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
      },
    });

    return NextResponse.json({ folder });
  });
}

export async function DELETE(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return jsonError('MISSING_ID', 400);

    const folder = await prisma.emailTemplateFolder.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!folder) return jsonError('NOT_FOUND', 404);

    await prisma.emailTemplateFolder.delete({ where: { id } });

    return NextResponse.json({ success: true });
  });
}
