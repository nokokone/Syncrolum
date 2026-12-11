// Résolution de l'organisation pour les Server Actions ('use server').
//
// Une Server Action est un point d'entrée HTTP public : n'importe qui peut
// l'appeler avec n'importe quels arguments. L'identifiant d'organisation
// envoyé par le navigateur n'est donc qu'un CANDIDAT : on authentifie
// l'utilisateur, puis on vérifie qu'il a réellement accès à cette
// organisation (propriétaire, membre, ou agence parente autorisée) avant de
// la renvoyer. Sans candidat, on retombe sur la même résolution que les
// routes API (cookie active-org vérifié, puis organisation possédée, puis
// première appartenance).
import 'server-only';
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { resolveUserOrganization, userHasOrgAccess } from '@/app/api/syncrolum/_helpers';

export class TenantAccessError extends Error {
  readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NO_ORGANIZATION';
  constructor(code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NO_ORGANIZATION') {
    super(
      code === 'UNAUTHENTICATED'
        ? 'Session expirée. Reconnectez-vous.'
        : code === 'FORBIDDEN'
          ? 'Accès refusé à cette organisation.'
          : 'Aucune organisation associée à ce compte.',
    );
    this.name = 'TenantAccessError';
    this.code = code;
  }
}

export interface ActionTenant {
  userId: string;
  organizationId: string;
}

/**
 * Authentifie l'appelant d'une Server Action et renvoie l'organisation sur
 * laquelle il a le droit d'agir. Lève TenantAccessError sinon.
 */
export async function requireActionOrg(explicitOrgId?: string | null): Promise<ActionTenant> {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) throw new TenantAccessError('UNAUTHENTICATED');
  const userId = auth.user.sub;

  const candidate = typeof explicitOrgId === 'string' ? explicitOrgId.trim() : '';
  if (candidate) {
    if (!(await userHasOrgAccess(userId, candidate))) {
      throw new TenantAccessError('FORBIDDEN');
    }
    return { userId, organizationId: candidate };
  }

  const organizationId = await resolveUserOrganization(userId);
  if (!organizationId) throw new TenantAccessError('NO_ORGANIZATION');
  return { userId, organizationId };
}
