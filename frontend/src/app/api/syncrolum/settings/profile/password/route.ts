export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { updateUserPassword } from '@/lib/server/settings/service';

const PasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Le mot de passe actuel est requis'),
  newPassword: z.string().min(8, 'Le nouveau mot de passe doit comporter au moins 8 caractères'),
});

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = PasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    await updateUserPassword(gate.userId, parsed.data.currentPassword, parsed.data.newPassword);
    return NextResponse.json({ success: true, message: 'Mot de passe mis à jour avec succès.' });
  } catch (err: unknown) {
    return jsonError(
      400,
      (err instanceof Error ? err.message : undefined) || 'Échec du changement de mot de passe',
    );
  }
}
