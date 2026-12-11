export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { MLM_AGENT_TEMPLATES } from '@/lib/syncrolum/ai/agent-templates';
import type { Prisma } from '@prisma/client';

const agentSchema = z.object({
  name: z.string().trim().min(1).max(100),
  role: z.string().default('ASSISTANT'),
  modelProvider: z.enum(['openrouter', 'google']).default('openrouter'),
  modelId: z.string().default('deepseek/deepseek-chat'),
  systemPrompt: z.string().default(''),
  tone: z.string().default('CHALEUREUX'),
  ragThreshold: z.number().min(0.05).max(1.0).default(0.35),
  allowedTools: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  creationMode: z.enum(['GUIDED_FORM', 'PROMPT_BASED']).default('GUIDED_FORM'),
  executionMode: z.enum(['AUTO_PILOT', 'SUGGESTIVE', 'OFF']).default('AUTO_PILOT'),
  isPrimary: z.boolean().default(false),
  channels: z.array(z.string()).default(['WHATSAPP', 'LIVE_CHAT', 'SMS']),
  waitTimeSeconds: z.number().int().min(0).max(60).default(3),
  initialMessage: z.string().max(300).optional().nullable(),
  collectFieldsJson: z.record(z.string(), z.boolean()).default({
    name: true,
    email: true,
    phone: false,
    address: false,
    city: false,
  }),
  customGoalsJson: z
    .array(
      z.union([
        z.object({
          id: z.string().optional(),
          question: z.string().optional(),
          goal: z.string().optional(),
          targetContactField: z.string().optional(),
          skipIfFilled: z.boolean().default(true),
        }),
        z.record(z.string(), z.unknown()),
      ]),
    )
    .default([]),
  fallbackNotifyJson: z
    .union([
      z.object({
        enabled: z.boolean().default(false),
        targets: z.array(z.string()).default(['ADMINS']),
        customEmail: z.string().email().optional().nullable(),
      }),
      z.object({
        email: z.string().optional().nullable(),
        webhook: z.string().optional().nullable(),
      }),
      z.record(z.string(), z.unknown()),
    ])
    .optional()
    .nullable(),
  folderIds: z.array(z.string()).optional(),
  brandVoiceId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const agents = await prisma.aiAgent.findMany({
    where: { organizationId: gate.organizationId },
    include: {
      folderAccess: {
        include: { folder: true },
      },
      _count: {
        select: { usageLogs: true },
      },
    },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  });

  return NextResponse.json({
    ok: true,
    agents,
    templates: MLM_AGENT_TEMPLATES,
  });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = agentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // Si marqué comme agent principal, désactiver le statut sur les autres agents de l'organisation
  if (data.isPrimary) {
    await prisma.aiAgent.updateMany({
      where: { organizationId: gate.organizationId, isPrimary: true },
      data: { isPrimary: false },
    });
  }

  // Association automatique de la Brand Voice active si non fournie
  let brandVoiceId = data.brandVoiceId;
  if (!brandVoiceId) {
    const defaultVoice = await prisma.marketingBrandVoice.findFirst({
      where: { organizationId: gate.organizationId, isDefault: true },
    });
    if (defaultVoice) {
      brandVoiceId = defaultVoice.id;
    }
  }

  const created = await prisma.aiAgent.create({
    data: {
      organizationId: gate.organizationId,
      name: data.name,
      role: data.role,
      modelProvider: data.modelProvider,
      modelId: data.modelId,
      systemPrompt: data.systemPrompt,
      tone: data.tone,
      ragThreshold: data.ragThreshold,
      allowedTools: data.allowedTools,
      isActive: data.isActive,
      creationMode: data.creationMode,
      executionMode: data.executionMode,
      isPrimary: data.isPrimary,
      channels: data.channels as Prisma.InputJsonValue,
      waitTimeSeconds: data.waitTimeSeconds,
      initialMessage: data.initialMessage ?? null,
      collectFieldsJson: data.collectFieldsJson as Prisma.InputJsonValue,
      customGoalsJson: data.customGoalsJson as Prisma.InputJsonValue,
      fallbackNotifyJson: data.fallbackNotifyJson as Prisma.InputJsonValue,
      brandVoiceId: brandVoiceId ?? null,
    },
  });

  if (data.folderIds && data.folderIds.length > 0) {
    await prisma.agentKnowledgeAccess.createMany({
      data: data.folderIds.map((fId) => ({
        agentId: created.id,
        folderId: fId,
      })),
      skipDuplicates: true,
    });
  }

  const fullAgent = await prisma.aiAgent.findUnique({
    where: { id: created.id },
    include: {
      folderAccess: { include: { folder: true } },
    },
  });

  return NextResponse.json({ ok: true, agent: fullAgent ?? created }, { status: 201 });
}
