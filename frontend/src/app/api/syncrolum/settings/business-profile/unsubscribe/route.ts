export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { updateUnsubscribeContent, checkUserIsAdmin } from '@/lib/server/settings/service';

const UnsubscribeSchema = z.object({
  content: z
    .string()
    .trim()
    .min(10, 'Le contenu est trop court')
    .refine((val) => val.includes('/*unsubscribe*/'), {
      message: 'Le contenu doit obligatoirement inclure la balise /*unsubscribe*/',
    }),
  applyToAllSubAccounts: z.boolean().optional().default(false),
});

export async function PATCH(req: NextRequest) {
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

  const parsed = UnsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const result = await updateUnsubscribeContent(
      gate.organizationId,
      gate.userId,
      parsed.data.content,
      parsed.data.applyToAllSubAccounts,
    );
    return NextResponse.json(result);
  } catch (err: unknown) {
    const isForbidden = (err instanceof Error ? err.message : undefined)?.includes(
      'réservée aux administrateurs',
    );
    return jsonError(
      isForbidden ? 403 : 400,
      (err instanceof Error ? err.message : undefined) ||
        'Impossible de mettre à jour le contenu de désinscription',
    );
  }
}
