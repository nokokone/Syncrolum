export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { WorkflowAiGenerator } from '@/lib/syncrolum/automations/workflow-ai-generator';
import type { WorkflowGraph } from '@/lib/syncrolum/automations/recipes';

const aiGenerateSchema = z.object({
  prompt: z.string().trim().min(3, 'Le prompt doit comporter au moins 3 caractères').max(2000),
  existingGraph: z.any().optional(),
});

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = aiGenerateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await WorkflowAiGenerator.generateWorkflowFromPrompt(
      parsed.data.prompt,
      parsed.data.existingGraph as WorkflowGraph | undefined,
    );

    return NextResponse.json({
      ok: true,
      name: result.name,
      description: result.description,
      graph: result.graph,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error: 'AI_GENERATION_FAILED',
        message: (err as Error)?.message || 'Erreur lors de la génération IA du workflow',
      },
      { status: 500 },
    );
  }
}
