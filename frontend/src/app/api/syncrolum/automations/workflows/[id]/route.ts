export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const updateWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  folderId: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'PAUSED', 'DELETED']).optional(),
  graphJson: z.record(z.string(), z.any()).optional(),
  settingsJson: z.record(z.string(), z.any()).optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const workflow = await prisma.automationWorkflow.findFirst({
    where: { id, organizationId: gate.organizationId },
    include: {
      folder: { select: { id: true, name: true } },
      _count: { select: { enrollments: true, logs: true } },
    },
  });

  if (!workflow) {
    return NextResponse.json({ ok: false, error: 'WORKFLOW_NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, workflow });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.automationWorkflow.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!existing) {
    return NextResponse.json({ ok: false, error: 'WORKFLOW_NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateWorkflowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.folderId !== undefined) data.folderId = parsed.data.folderId;
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.graphJson !== undefined) data.graphJson = parsed.data.graphJson;
  if (parsed.data.settingsJson !== undefined) data.settingsJson = parsed.data.settingsJson;

  const updated = await prisma.automationWorkflow.update({
    where: { id },
    data,
    include: {
      folder: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ ok: true, workflow: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.automationWorkflow.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!existing) {
    return NextResponse.json({ ok: false, error: 'WORKFLOW_NOT_FOUND' }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const permanent = searchParams.get('permanent') === 'true';

  if (permanent) {
    await prisma.automationWorkflow.delete({ where: { id } });
  } else {
    // Soft-delete
    await prisma.automationWorkflow.update({
      where: { id },
      data: { status: 'DELETED' },
    });
  }

  return NextResponse.json({ ok: true, message: 'Workflow supprimé avec succès' });
}
