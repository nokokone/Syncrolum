export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { listPipelines, createPipeline, checkUserIsAdmin } from '@/lib/server/settings/service';

const CreateSchema = z.object({
  name: z.string().trim().min(1, 'Le nom du pipeline est requis').max(100),
  stages: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Nom requis').max(100),
        probability: z.number().min(0).max(100).optional(),
        color: z.string().optional(),
        reportVisible: z.boolean().optional(),
        position: z.number().int().optional(),
      }),
    )
    .min(1, 'Au moins une étape requise'),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const pipelines = await listPipelines(gate.organizationId);
    return NextResponse.json({ pipelines });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const pipeline = await createPipeline(gate.organizationId, parsed.data);
    return NextResponse.json({ success: true, pipeline }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de créer le pipeline',
    );
  }
}
