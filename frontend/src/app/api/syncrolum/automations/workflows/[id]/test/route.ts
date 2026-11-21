export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { WorkflowEngine } from '@/lib/syncrolum/automations/workflow-engine';

const testSchema = z.object({
  contactId: z.string().min(1),
  dryRun: z.boolean().default(true),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const workflow = await prisma.automationWorkflow.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!workflow) {
    return NextResponse.json({ ok: false, error: 'WORKFLOW_NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { contactId, dryRun } = parsed.data;

  // Vérifier que le contact appartient bien à l'organisation
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, organizationId: gate.organizationId },
  });

  if (!contact) {
    return NextResponse.json({ ok: false, error: 'CONTACT_NOT_FOUND' }, { status: 404 });
  }

  try {
    const report = await WorkflowEngine.runWorkflowTest(id, contactId, { dryRun });
    return NextResponse.json({ ok: true, report });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: 'EXECUTION_ERROR',
        message: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
