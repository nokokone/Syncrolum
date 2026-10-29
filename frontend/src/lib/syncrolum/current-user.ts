import 'server-only';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';

/**
 * Resolve the current authenticated User from the session cookie.
 *
 * Returns null when:
 * - no access cookie is present (middleware normally prevents this reaching here);
 * - the cookie is malformed or the user is suspended;
 * - the DB lookup fails (transient).
 *
 * This is intentionally defensive — any UI relying on it must handle null.
 * Hard access control lives in the API routes (requireAuth, requireOrgRole),
 * NOT in this helper. This exists only for rendering (greeting, avatar).
 */
export async function getCurrentUser() {
  try {
    const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'syncrolum';
    const jar = await cookies();
    const token = jar.get(`${COOKIE_PREFIX}-token`)?.value;
    if (!token) return null;

    // Decode the JWT without verifying — the middleware + API routes handle
    // verification. Here we only want the uid for a lightweight lookup.
    // jose.jwtDecode would be cleaner, but to avoid an extra import on every
    // app render we parse the payload directly.
    const payload = decodeJwtPayload(token);
    if (!payload?.sub) return null;

    const user = await prisma.user.findFirst({
      where: { id: payload.sub as string, status: 'ACTIVE' },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        role: true,
      },
    });

    return user;
  } catch {
    return null;
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1];
    if (!payload) return null;
    const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
    const b64 = padded.replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(b64, 'base64').toString('utf-8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Resolve the current user's primary (first-owned) Organization, creating
 * a default one on first access if the user has none.
 *
 * Multi-org users will later get an active-org picker in the UI; for now
 * every call returns the first row — simple, enough for MVP.
 */
export async function getCurrentOrg(userId: string) {
  // Prefer an owned org; fall back to any membership.
  const owned = await prisma.organization.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: 'asc' },
  });
  if (owned) return owned;

  const membership = await prisma.organizationMember.findFirst({
    where: { userId },
    include: { organization: true },
    orderBy: { createdAt: 'asc' },
  });
  if (membership) return membership.organization;

  return null;
}
