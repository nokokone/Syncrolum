export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const workflow = await prisma.automationWorkflow.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!workflow) {
    return NextResponse.json({ ok: false, error: 'WORKFLOW_NOT_FOUND' }, { status: 404 });
  }

  const [enrollments, executionLogs] = await Promise.all([
    prisma.automationEnrollment.findMany({
      where: { workflowId: id },
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
      take: 50,
    }),
    prisma.automationExecutionLog.findMany({
      where: { workflowId: id },
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { executedAt: 'desc' },
      take: 100,
    }),
  ]);

  return NextResponse.json({
    ok: true,
    enrollments,
    executionLogs,
  });
}
