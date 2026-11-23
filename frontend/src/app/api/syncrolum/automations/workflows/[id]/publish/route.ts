export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const workflow = await prisma.automationWorkflow.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!workflow) {
    return NextResponse.json({ ok: false, error: 'WORKFLOW_NOT_FOUND' }, { status: 404 });
  }

  const nextStatus = workflow.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';

  const updated = await prisma.automationWorkflow.update({
    where: { id },
    data: { status: nextStatus },
  });

  return NextResponse.json({
    ok: true,
    status: updated.status,
    isPublished: updated.status === 'PUBLISHED',
  });
}
