// Shared helpers for the Syncrolum CRM API surface:
// - requireUserAndOrg(): auth gate + resolves the caller's current Organization
//   (first owned org by default; multi-org users will later get a picker).
// - jsonError: short error builder with stable `error` codes the client switches on.
// All CRM routes MUST use requireUserAndOrg so no cross-tenant read/write slips.
import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';

export async function requireUserAndOrg(
  req: NextRequest,
  { needCsrf = true }: { needCsrf?: boolean } = {},
): Promise<{ userId: string; organizationId: string } | NextResponse> {
  if (needCsrf) {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
  }
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;

  const owned = await prisma.organization.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (owned) return { userId, organizationId: owned.id };

  const membership = await prisma.organizationMember.findFirst({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: { organizationId: true },
  });
  if (!membership) {
    return NextResponse.json(
      { error: 'NO_ORGANIZATION', message: 'User has no organization yet.' },
      { status: 404 },
    );
  }
  return { userId, organizationId: membership.organizationId };
}

export function jsonError(code: string, status: number, message?: string): NextResponse {
  return NextResponse.json({ error: code, message: message ?? code }, { status });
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
