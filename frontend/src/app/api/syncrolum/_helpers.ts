// Shared helpers for the Syncrolum CRM API surface:
// - requireUserAndOrg(): auth gate + resolves the caller's current Organization.
//   Honors the `syncrolum-active-org` cookie when the user has access to
//   that org (ownership, direct membership, or agency-parent). Falls back to
//   first-owned, then first-membership.
// - jsonError: short error builder with stable `error` codes the client switches on.
// All CRM routes MUST use requireUserAndOrg so no cross-tenant read/write slips.
import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { createLogger } from '@/lib/server/logger';
const log = createLogger();

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'syncrolum';
const ACTIVE_ORG_COOKIE = `${COOKIE_PREFIX}-active-org`;

/**
 * Returns true when the user has access to the organization identified by
 * `orgId`, either:
 *   - they own it (ownerId match)
 *   - they are a direct member
 *   - the org is a SUB_ACCOUNT whose parent they own or are a member of
 *     (agency mode: the agency owner implicitly controls all children).
 */
async function userHasOrgAccess(userId: string, orgId: string): Promise<boolean> {
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { id: true, ownerId: true, parentOrganizationId: true, kind: true },
  });
  if (!org) return false;
  if (org.ownerId === userId) return true;
  const membership = await prisma.organizationMember.findFirst({
    where: { organizationId: orgId, userId },
    select: { id: true },
  });
  if (membership) return true;
  // Agency: if this is a sub-account and the user controls the parent, allow.
  if (org.kind === 'SUB_ACCOUNT' && org.parentOrganizationId) {
    const parent = await prisma.organization.findUnique({
      where: { id: org.parentOrganizationId },
      select: { ownerId: true },
    });
    // Agency OWNER always has access to every sub-account.
    if (parent?.ownerId === userId) return true;
    // Non-owner members of the parent get access ONLY to sub-accounts
    // explicitly granted through allowedSubAccountIds.
    const parentMembership = await prisma.organizationMember.findFirst({
      where: { organizationId: org.parentOrganizationId, userId },
      select: { allowedSubAccountIds: true },
    });
    if (parentMembership?.allowedSubAccountIds.includes(orgId)) return true;
  }
  return false;
}

export async function requireUserAndOrg(
  req: NextRequest,
  { needCsrf = true }: { needCsrf?: boolean } = {},
): Promise<{ userId: string; organizationId: string } | NextResponse> {
  // V4 §M-01-c — garde-fou: on refuse de désarmer CSRF sur une méthode
  // mutante, même quand un dev explicite `needCsrf: false`. Si une route
  // doit vraiment appliquer une logique CSRF personnalisée, elle doit
  // appeler verifyCsrf(req) elle-même en amont. Cette garde renvoie un
  // 500 serveur (code stable `CSRF_BYPASS_DISALLOWED`) + log ERROR pour
  // être catché en dev/CI avant la prod.
  const method = req.method.toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  if (isMutation && !needCsrf) {
    log.error(
      `[requireUserAndOrg] CSRF_BYPASS_DISALLOWED on ${method} ${req.nextUrl?.pathname ?? ''} — mutations may not pass needCsrf:false.`,
    );
    return NextResponse.json(
      {
        error: 'CSRF_BYPASS_DISALLOWED',
        message:
          'Server misconfiguration: a mutating handler attempted to disable CSRF. Report this as a bug.',
      },
      { status: 500 },
    );
  }
  if (needCsrf) {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
  }
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;

  const organizationId = await resolveUserOrganization(userId);
  if (!organizationId) {
    return NextResponse.json(
      { error: 'NO_ORGANIZATION', message: 'User has no organization yet.' },
      { status: 404 },
    );
  }
  return { userId, organizationId };
}

/**
 * Résout l'organisation active d'un utilisateur, uniquement côté serveur :
 *   1. le cookie active-org, seulement si l'utilisateur y a réellement accès ;
 *   2. sinon sa première organisation possédée (PRIMARY en premier) ;
 *   3. sinon sa première appartenance.
 * Renvoie null si l'utilisateur n'a aucune organisation.
 */
export async function resolveUserOrganization(userId: string): Promise<string | null> {
  // 1. Honor the active-org cookie when the user actually has access.
  const cookieStore = await cookies();
  const activeOrgCookie = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
  if (activeOrgCookie && (await userHasOrgAccess(userId, activeOrgCookie))) {
    return activeOrgCookie;
  }

  // 2. First owned org (PRIMARY preferred — the user's own agency root).
  const owned = await prisma.organization.findFirst({
    where: { ownerId: userId },
    orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });
  if (owned) return owned.id;

  // 3. First membership.
  const membership = await prisma.organizationMember.findFirst({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: { organizationId: true },
  });
  return membership?.organizationId ?? null;
}

export { userHasOrgAccess, ACTIVE_ORG_COOKIE };

export function jsonError(
  codeOrStatus: string | number,
  statusOrMessage?: number | string,
  messageOrDetails?: unknown,
): NextResponse {
  if (typeof codeOrStatus === 'number') {
    const status = codeOrStatus;
    const msg = typeof statusOrMessage === 'string' ? statusOrMessage : 'Error';
    const code =
      status === 404
        ? 'NOT_FOUND'
        : status === 403
          ? 'FORBIDDEN'
          : status === 401
            ? 'UNAUTHORIZED'
            : status === 400
              ? 'BAD_REQUEST'
              : status === 409
                ? 'CONFLICT'
                : 'INTERNAL_ERROR';
    return NextResponse.json({ error: code, message: msg, details: messageOrDetails }, { status });
  }
  const code = codeOrStatus;
  const status = typeof statusOrMessage === 'number' ? statusOrMessage : 400;
  return NextResponse.json(
    {
      error: code,
      message: (typeof messageOrDetails === 'string' ? messageOrDetails : undefined) ?? code,
    },
    { status },
  );
}

// Build a Prisma `data` object with ONLY the keys explicitly present in the
// parsed Zod payload. `exactOptionalPropertyTypes: true` in tsconfig forbids
// setting any Prisma field to `undefined`, so we must omit absent keys
// entirely instead of including them with `undefined` values. The return
// type promises Prisma that NO value is undefined.
type NonUndefined<T> = { [K in keyof T]: Exclude<T[K], undefined> };
export function pickDefined<T extends Record<string, unknown>>(obj: T): Partial<NonUndefined<T>> {
  const out: Record<string, unknown> = {};
  for (const k in obj) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out as Partial<NonUndefined<T>>;
}
