// V11 — Helper d'auth spécifique au module Marketing de Réseau.
// Enchaîne `requireUserAndOrg` (auth + CSRF + résolution org) puis
// `requireMlmEnabled` (flag Organization.mlmEnabled). Toutes les 15 routes
// /api/syncrolum/network-marketing/* passent par ici — un seul point
// d'entrée garantit qu'aucune route ne contourne le flag par oubli.
import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg } from '../_helpers';
import { requireMlmEnabled } from '@/lib/server/mlm/require-mlm-enabled';

export async function requireMlmUserAndOrg(
  req: NextRequest,
  opts?: { needCsrf?: boolean },
): Promise<{ userId: string; organizationId: string } | NextResponse> {
  const auth = await requireUserAndOrg(req, opts ?? {});
  if (auth instanceof NextResponse) return auth;
  const gate = await requireMlmEnabled(auth.organizationId);
  if (gate) return gate;
  return auth;
}

export { jsonError, pickDefined } from '../_helpers';
