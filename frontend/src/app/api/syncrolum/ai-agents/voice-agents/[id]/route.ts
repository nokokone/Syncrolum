export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const updateVoiceAgentSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  greetingMessage: z.string().trim().min(1).optional(),
  voiceProfile: z.string().optional(),
  language: z.string().optional(),
  phoneNumber: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const agent = await prisma.voiceAiAgent.findFirst({
    where: { id, organizationId: gate.organizationId },
  });

  if (!agent) {
    return NextResponse.json({ error: 'VOICE_AGENT_NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, voiceAgent: agent });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.voiceAiAgent.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'VOICE_AGENT_NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateVoiceAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.greetingMessage !== undefined) data.greetingMessage = parsed.data.greetingMessage;
  if (parsed.data.voiceProfile !== undefined) data.voiceProfile = parsed.data.voiceProfile;
  if (parsed.data.language !== undefined) data.language = parsed.data.language;
  if (parsed.data.phoneNumber !== undefined) data.phoneNumber = parsed.data.phoneNumber;
  if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;

  const updated = await prisma.voiceAiAgent.update({
    where: { id },
    data: data as any,
  });

  return NextResponse.json({ ok: true, voiceAgent: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.voiceAiAgent.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'VOICE_AGENT_NOT_FOUND' }, { status: 404 });
  }

  await prisma.voiceAiAgent.delete({ where: { id } });

  return NextResponse.json({ ok: true, message: 'Agent vocal supprimé' });
}
