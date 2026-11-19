// GET  /api/syncrolum/automations — list rules for the current org
// POST /api/syncrolum/automations — create a new rule
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const TRIGGERS = [
  'CONTACT_CREATED',
  'DEAL_WON',
  'DEAL_STAGE_CHANGED',
  'FORM_SUBMITTED',
  'TASK_OVERDUE',
  'APPOINTMENT_BOOKED',
  'LINK_CLICKED',
  'INBOUND_SMS',
  'ORDER_COMPLETED',
] as const;
const ACTIONS = [
  'SEND_EMAIL',
  'SEND_SMS',
  'CREATE_TASK',
  'ADD_TAG',
  'SET_CONTACT_STAGE',
  'ADD_NOTE',
  'WORKFLOW_DAG',
] as const;

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  trigger: z.enum(TRIGGERS),
  triggerConfig: z.record(z.string(), z.unknown()).optional(),
  action: z.enum(ACTIONS),
  actionConfig: z.record(z.string(), z.unknown()),
  enabled: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.automation.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { runs: true } },
        runs: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true, status: true },
        },
      },
    });
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;
    const automation = await prisma.automation.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        trigger: d.trigger,
        triggerConfig: (d.triggerConfig ?? {}) as object,
        action: d.action,
        actionConfig: d.actionConfig as object,
        enabled: d.enabled ?? true,
      },
    });
    return NextResponse.json({ ok: true, automation }, { status: 201 });
  });
}
