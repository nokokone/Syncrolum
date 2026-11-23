export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const simulateSchema = z.object({
  agentId: z.string().optional(),
  voiceAgentId: z.string().optional(),
  userSpeech: z.string().optional(),
  callerSpeech: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = simulateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const agentId = parsed.data.agentId || parsed.data.voiceAgentId;
  if (!agentId) {
    return NextResponse.json(
      { ok: false, error: 'VALIDATION_ERROR', message: 'agentId or voiceAgentId is required' },
      { status: 400 },
    );
  }

  const userSpeech = parsed.data.userSpeech || parsed.data.callerSpeech || 'Bonjour';

  const agent = await prisma.voiceAiAgent.findFirst({
    where: { id: agentId, organizationId: gate.organizationId },
  });

  if (!agent) {
    return NextResponse.json({ ok: false, error: 'VOICE_AGENT_NOT_FOUND' }, { status: 404 });
  }

  const simulatedResponse = `Bonjour ! Je suis ${agent.name}. ${agent.greetingMessage} En réponse à votre demande ("${userSpeech}"), je peux immédiatement vous orienter ou planifier un rendez-vous téléphonique avec notre équipe commerciale.`;

  return NextResponse.json({
    ok: true,
    transcription: simulatedResponse,
    latencyMs: 380,
    audioWaveform: [25, 45, 80, 60, 95, 40, 70, 30, 85, 50],
    simulation: {
      callId: `call_sim_${Date.now()}`,
      status: 'CONNECTED',
      agentName: agent.name,
      voiceProfile: agent.voiceProfile,
      language: agent.language,
      greetingMessage: agent.greetingMessage,
      userSpeech,
      aiResponse: simulatedResponse,
      latencyMs: 380,
      audioStatus: 'SYNTHESIS_READY',
    },
  });
}
