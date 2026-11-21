export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import type { Prisma } from '@prisma/client';

const updateAgentSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  role: z.string().optional(),
  modelProvider: z.enum(['openrouter', 'google']).optional(),
  modelId: z.string().optional(),
  systemPrompt: z.string().optional(),
  tone: z.string().optional(),
  ragThreshold: z.number().min(0.05).max(1.0).optional(),
  allowedTools: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  creationMode: z.enum(['GUIDED_FORM', 'PROMPT_BASED']).optional(),
  executionMode: z.enum(['AUTO_PILOT', 'SUGGESTIVE', 'OFF']).optional(),
  isPrimary: z.boolean().optional(),
  channels: z.array(z.string()).optional(),
  waitTimeSeconds: z.number().int().min(0).max(60).optional(),
  initialMessage: z.string().max(300).optional().nullable(),
  collectFieldsJson: z.record(z.string(), z.boolean()).optional(),
  customGoalsJson: z
    .array(
      z.object({
        id: z.string(),
        question: z.string(),
        targetContactField: z.string(),
        skipIfFilled: z.boolean().default(true),
      }),
    )
    .optional(),
  fallbackNotifyJson: z
    .object({
      enabled: z.boolean(),
      targets: z.array(z.string()),
      customEmail: z.string().email().optional().nullable(),
    })
    .optional(),
  folderIds: z.array(z.string()).optional(),
  brandVoiceId: z.string().optional().nullable(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const agent = await prisma.aiAgent.findFirst({
    where: { id, organizationId: gate.organizationId },
    include: {
      folderAccess: { include: { folder: true } },
      _count: { select: { usageLogs: true } },
    },
  });

  if (!agent) {
    return NextResponse.json({ error: 'AGENT_NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, agent });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.aiAgent.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'AGENT_NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // Si on définit cet agent comme principal, révoquer le statut des autres
  if (data.isPrimary === true) {
    await prisma.aiAgent.updateMany({
      where: { organizationId: gate.organizationId, isPrimary: true, id: { not: id } },
      data: { isPrimary: false },
    });
  }

  const updateData: Prisma.AiAgentUpdateInput = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.role !== undefined) updateData.role = data.role;
  if (data.modelProvider !== undefined) updateData.modelProvider = data.modelProvider;
  if (data.modelId !== undefined) updateData.modelId = data.modelId;
  if (data.systemPrompt !== undefined) updateData.systemPrompt = data.systemPrompt;
  if (data.tone !== undefined) updateData.tone = data.tone;
  if (data.ragThreshold !== undefined) updateData.ragThreshold = data.ragThreshold;
  if (data.allowedTools !== undefined) updateData.allowedTools = data.allowedTools;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.creationMode !== undefined) updateData.creationMode = data.creationMode;
  if (data.executionMode !== undefined) updateData.executionMode = data.executionMode;
  if (data.isPrimary !== undefined) updateData.isPrimary = data.isPrimary;
  if (data.channels !== undefined) updateData.channels = data.channels as Prisma.InputJsonValue;
  if (data.waitTimeSeconds !== undefined) updateData.waitTimeSeconds = data.waitTimeSeconds;
  if (data.initialMessage !== undefined) updateData.initialMessage = data.initialMessage;
  if (data.collectFieldsJson !== undefined)
    updateData.collectFieldsJson = data.collectFieldsJson as Prisma.InputJsonValue;
  if (data.customGoalsJson !== undefined)
    updateData.customGoalsJson = data.customGoalsJson as Prisma.InputJsonValue;
  if (data.fallbackNotifyJson !== undefined)
    updateData.fallbackNotifyJson = data.fallbackNotifyJson as Prisma.InputJsonValue;
  if (data.brandVoiceId !== undefined) updateData.brandVoiceId = data.brandVoiceId;

  const updated = await prisma.aiAgent.update({
    where: { id },
    data: updateData,
  });

  if (data.folderIds !== undefined) {
    await prisma.agentKnowledgeAccess.deleteMany({
      where: { agentId: id },
    });
    if (data.folderIds.length > 0) {
      await prisma.agentKnowledgeAccess.createMany({
        data: data.folderIds.map((fId) => ({ agentId: id, folderId: fId })),
      });
    }
  }

  const fullAgent = await prisma.aiAgent.findUnique({
    where: { id },
    include: {
      folderAccess: { include: { folder: true } },
    },
  });

  return NextResponse.json({ ok: true, agent: fullAgent });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.aiAgent.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'AGENT_NOT_FOUND' }, { status: 404 });
  }

  await prisma.aiAgent.delete({ where: { id } });

  return NextResponse.json({ ok: true, message: 'Agent supprimé' });
}
