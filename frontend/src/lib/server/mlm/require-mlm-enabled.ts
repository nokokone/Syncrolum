import 'server-only';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';

/**
 * V11 — Guard d'activation du module Marketing de Réseau.
 *
 * Toutes les routes `/api/syncrolum/network-marketing/*` (V1 → V10) doivent
 * appeler ce guard APRÈS `requireUserAndOrg` et AVANT la logique métier :
 *
 *   const auth = await requireUserAndOrg(req);
 *   if (auth instanceof NextResponse) return auth;
 *   const gate = await requireMlmEnabled(auth.organizationId);
 *   if (gate) return gate;
 *
 * Renvoie 403 `MLM_DISABLED` quand `Organization.mlmEnabled === false`.
 * Par défaut la colonne vaut `true` — le module est opt-out, pas opt-in.
 *
 * Le frontend reconnaît `ApiError.status === 403` et affiche
 * "Module Marketing de réseau désactivé pour cet espace." dans chaque Hub
 * câblé (V1 → V10, pattern uniforme).
 */
export async function requireMlmEnabled(organizationId: string): Promise<NextResponse | null> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { mlmEnabled: true },
  });
  if (!org) {
    return NextResponse.json(
      { error: 'NOT_FOUND', message: 'Organization not found.' },
      { status: 404 },
    );
  }
  if (!org.mlmEnabled) {
    return NextResponse.json(
      {
        error: 'MLM_DISABLED',
        message:
          "Module Marketing de réseau désactivé pour cet espace. Activez-le dans les paramètres de l'organisation.",
      },
      { status: 403 },
    );
  }
  return null;
}
