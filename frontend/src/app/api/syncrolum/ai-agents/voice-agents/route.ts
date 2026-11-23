export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const voiceAgentSchema = z.object({
  name: z.string().trim().min(1).max(100),
  greetingMessage: z.string().trim().min(1),
  voiceProfile: z.string().default('Alloy'),
  language: z.string().default('fr-FR'),
  phoneNumber: z.string().optional().nullable(),
  isActive: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const agents = await prisma.voiceAiAgent.findMany({
    where: { organizationId: gate.organizationId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ ok: true, voiceAgents: agents });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = voiceAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await prisma.voiceAiAgent.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
      greetingMessage: parsed.data.greetingMessage,
      voiceProfile: parsed.data.voiceProfile,
      language: parsed.data.language,
      phoneNumber: parsed.data.phoneNumber ?? null,
      isActive: parsed.data.isActive,
    },
  });

  return NextResponse.json({ ok: true, agent: created, voiceAgent: created }, { status: 201 });
}
