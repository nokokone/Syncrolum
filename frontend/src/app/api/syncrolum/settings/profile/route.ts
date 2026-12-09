export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { getUserProfile, updateUserProfile } from '@/lib/server/settings/service';

const UpdateSchema = z.object({
  name: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(50).optional().nullable(),
  extension: z.string().trim().max(20).optional().nullable(),
  avatarUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  platformLanguage: z.enum(['fr', 'en']).optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const profile = await getUserProfile(gate.userId, gate.organizationId);
    if (!profile) return jsonError(404, 'Profil utilisateur introuvable');
    return NextResponse.json({ profile });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const res = await updateUserProfile(gate.userId, gate.organizationId, {
      ...parsed.data,
      phone: parsed.data.phone ?? undefined,
      extension: parsed.data.extension ?? undefined,
      avatarUrl: parsed.data.avatarUrl ?? undefined,
    });
    return NextResponse.json({ ...res });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de mettre à jour le profil',
    );
  }
}
