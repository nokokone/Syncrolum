import 'server-only';
import { prisma } from '@/lib/server/prisma';
import { verifySessionSSR } from '@/lib/server/auth';
import { redirect } from 'next/navigation';

/**
 * Resolve the current authenticated User from the session cookie.
 *
 * Utilise `verifySessionSSR` (jose.jwtVerify) pour valider
 * mathématiquement la signature HMAC et l'expiration du JWT (P0 / T-01).
 * Tout token falsifié, expiré ou sans signature valide est immédiatement rejeté.
 */
export async function getCurrentUser() {
  try {
    const session = await verifySessionSSR();
    if (!session?.sub) return null;

    const user = await prisma.user.findFirst({
      where: { id: session.sub, status: 'ACTIVE' },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        role: true,
        onboardingCompleted: true,
        onboardingStep: true,
      },
    });

    return user;
  } catch {
    return null;
  }
}

/**
 * Version stricte avec redirection automatique : éjecte immédiatement vers /login
 * si la session est absente, si la signature JWT est falsifiée ou si le compte est inactif/suspendu.
 * Résout et attache également l'identifiant de l'organisation active (`currentOrganizationId`).
 */
export async function getCurrentUserOrRedirect(redirectUrl: string = '/login') {
  const session = await verifySessionSSR();

  if (!session || !session.sub) {
    redirect(redirectUrl);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub, status: 'ACTIVE' },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      role: true,
      onboardingCompleted: true,
      onboardingStep: true,
    },
  });

  if (!user) {
    redirect(redirectUrl);
  }

  const org = await getCurrentOrg(user.id);

  return {
    ...user,
    currentOrganizationId: org?.id ?? null,
  };
}

/**
 * Resolve the current user's primary (first-owned) Organization, creating
 * a default one on first access if the user has none.
 *
 * Multi-org users will later get an active-org picker in the UI; for now
 * every call returns the first row — simple, enough for MVP.
 *
 * V25 resilience net: if the DB has not yet received migration 25 (the
 * one that adds `mlmEnabled`), Prisma throws P2022 on the default SELECT.
 * We catch that specific error and retry with an explicit select of the
 * columns known to exist, then stitch `mlmEnabled: true` back in memory
 * (true = default per schema). Fixes the dashboard crash seen when the
 * code is ahead of the DB.
 */
const ORG_FALLBACK_SELECT = {
  id: true,
  slug: true,
  name: true,
  ownerId: true,
  kind: true,
  parentOrganizationId: true,
  plan: true,
  billingStatus: true,
  trialEndsAt: true,
  ai_settings: true,
  createdAt: true,
  updatedAt: true,
} as const;

function isMlmEnabledMissingError(err: unknown): boolean {
  const e = err as { code?: string; meta?: { column?: string; message?: string } };
  if (e?.code !== 'P2022') return false;
  const column = String(e?.meta?.column ?? '');
  const message = String(e?.meta?.message ?? '');
  return column.includes('mlmEnabled') || message.includes('mlmEnabled');
}

export async function getCurrentOrg(userId: string) {
  // Prefer an owned org; fall back to any membership.
  try {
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
  } catch (err) {
    if (!isMlmEnabledMissingError(err)) throw err;

    // Fallback path — DB has not received migration 25 yet.
    const owned = await prisma.organization.findFirst({
      where: { ownerId: userId },
      orderBy: { createdAt: 'asc' },
      select: ORG_FALLBACK_SELECT,
    });
    if (owned)
      return { ...owned, mlmEnabled: true } as unknown as NonNullable<
        Awaited<ReturnType<typeof prisma.organization.findFirst>>
      >;

    const membership = await prisma.organizationMember.findFirst({
      where: { userId },
      include: { organization: { select: ORG_FALLBACK_SELECT } },
      orderBy: { createdAt: 'asc' },
    });
    if (membership) {
      return { ...membership.organization, mlmEnabled: true } as unknown as NonNullable<
        Awaited<ReturnType<typeof prisma.organization.findFirst>>
      >;
    }
    return null;
  }
}
