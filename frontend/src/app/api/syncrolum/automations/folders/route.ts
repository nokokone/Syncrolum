export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const folderSchema = z.object({
  name: z.string().trim().min(1, 'Le nom du dossier est requis').max(80),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const folders = await prisma.automationFolder.findMany({
    where: { organizationId: gate.organizationId },
    include: {
      _count: {
        select: {
          workflows: {
            where: { status: { not: 'DELETED' } },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  // Compter également les workflows sans dossier (racine)
  const rootWorkflowsCount = await prisma.automationWorkflow.count({
    where: {
      organizationId: gate.organizationId,
      folderId: null,
      status: { not: 'DELETED' },
    },
  });

  return NextResponse.json({
    ok: true,
    folders: folders.map((f) => ({
      id: f.id,
      name: f.name,
      createdAt: f.createdAt,
      workflowCount: f._count.workflows,
    })),
    rootWorkflowsCount,
  });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = folderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const folder = await prisma.automationFolder.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
    },
  });

  return NextResponse.json({ ok: true, folder }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  let id = searchParams.get('id');

  if (!id) {
    try {
      const body = (await req.json()) as { id?: string };
      id = body?.id || null;
    } catch {
      // Pas de corps JSON, id reste null
    }
  }

  if (!id) {
    return NextResponse.json({ error: 'FOLDER_ID_REQUIRED' }, { status: 400 });
  }

  const existing = await prisma.automationFolder.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  // Dissocier les workflows associés (SetNull) avant suppression
  await prisma.automationWorkflow.updateMany({
    where: { folderId: id, organizationId: gate.organizationId },
    data: { folderId: null },
  });

  await prisma.automationFolder.delete({
    where: { id },
  });

  return NextResponse.json({ ok: true, deletedId: id });
}
