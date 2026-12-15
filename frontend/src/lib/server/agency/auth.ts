import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import type { Agency } from '@prisma/client';

const COOKIE_PREFIX = process.env.COOKIE_PREFIX || 'syncrolum';
export const ACTIVE_ORG_COOKIE = `${COOKIE_PREFIX}-active-org`;
export const AGENCY_MODE_COOKIE = `${COOKIE_PREFIX}-agency-mode`;

export interface AgencyAuthContext {
  userId: string;
  agency: Agency;
  agencyId: string;
  isOwner: boolean;
}

/**
 * Ensures the caller is authenticated and has AGENCY_OWNER or AGENCY_ADMIN access.
 * Non-agency members (e.g. client users of a sub-account) get HTTP 403 Forbidden.
 */
export async function requireAgencyAccess(
  req: NextRequest,
  { needCsrf = false }: { needCsrf?: boolean } = {},
): Promise<AgencyAuthContext | NextResponse> {
  if (needCsrf) {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
  }

  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;

  // 1. Look for existing Agency owned by this user
  let agency = await prisma.agency.findFirst({
    where: { ownerId: userId },
  });

  // 2. If no Agency row exists, check if user owns a PRIMARY Organization or has ADMIN role
  if (!agency) {
    const primaryOrg = await prisma.organization.findFirst({
      where: {
        ownerId: userId,
        kind: 'PRIMARY',
      },
    });

    if (primaryOrg) {
      // Create agency representation for this primary organization owner
      const slugBase = primaryOrg.slug || 'agency-' + userId.slice(0, 8);
      const uniqueSlug = `${slugBase}-${Date.now().toString().slice(-4)}`;
      agency = await prisma.agency.create({
        data: {
          name: primaryOrg.name || 'Mon Agence Syncrolum',
          slug: uniqueSlug,
          ownerId: userId,
          enhancedSecurity: true,
          mobileAppMode: 'GENERIC',
          showMobileDownloadLink: true,
        },
      });

      // Link this organization to the new agency
      await prisma.organization.update({
        where: { id: primaryOrg.id },
        data: {
          agencyId: agency.id,
          accountType: 'AGENCY_OWN',
        },
      });
    } else {
      // Check if user is an ADMIN member in an agency's primary organization
      // Isolation : seule l'organisation PRINCIPALE de l'agence donne le
      // contexte agence. Un admin d'un SOUS-COMPTE (qui porte aussi agencyId)
      // ne doit jamais hériter des droits de l'agence parente.
      const adminMembership = await prisma.organizationMember.findFirst({
        where: {
          userId,
          role: { in: ['OWNER', 'ADMIN'] },
          organization: {
            agencyId: { not: null },
            kind: 'PRIMARY',
          },
        },
        orderBy: { createdAt: 'asc' },
        include: {
          organization: {
            include: {
              agency: true,
            },
          },
        },
      });

      if (adminMembership?.organization.agency) {
        agency = adminMembership.organization.agency;
      }
    }
  }

  if (!agency) {
    return NextResponse.json(
      {
        error: 'FORBIDDEN',
        message:
          "Accès refusé. Cet espace requiert les privilèges Administrateur ou Propriétaire d'Agence.",
      },
      { status: 403 },
    );
  }

  return {
    userId,
    agency,
    agencyId: agency.id,
    isOwner: agency.ownerId === userId,
  };
}
