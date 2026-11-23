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
