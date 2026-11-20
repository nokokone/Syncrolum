export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const MlmRoleEnum = z.enum(['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER']);

const UpdateNetworkSchema = z.object({
  contactId: z.string().min(1),
  mlmRole: MlmRoleEnum.optional(),
  sponsorId: z.string().nullable().optional(),
});

/**
 * Traverses up the sponsor chain to detect cycles.
 * Returns true if candidateAncestorId is already an ancestor of candidateDescendantId.
 */
async function wouldCreateCycle(
  orgId: string,
  candidateAncestorId: string,
  candidateDescendantId: string,
): Promise<boolean> {
  let currentId: string | null = candidateDescendantId;
  const visited = new Set<string>();

  while (currentId) {
    if (currentId === candidateAncestorId) return true;
    if (visited.has(currentId)) return true; // Safety against pre-existing cycles
    visited.add(currentId);

    const contact: { sponsorId: string | null } | null = await prisma.contact.findFirst({
      where: { id: currentId, organizationId: orgId },
      select: { sponsorId: true },
    });

    currentId = contact?.sponsorId ?? null;
  }

  return false;
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const sponsorFilter = searchParams.get('sponsorId');
    const includeProspects = searchParams.get('includeProspects') === 'true';

    const whereClause: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (sponsorFilter) {
      whereClause.sponsorId = sponsorFilter;
    } else if (!includeProspects) {
      // By default show all members who have joined the network (not pure cold prospects)
      whereClause.mlmRole = { in: ['FILLEUL', 'ACTIF', 'LEADER'] };
    }

    const contacts = await prisma.contact.findMany({
      where: whereClause,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        sponsorId: true,
        stage: true,
        createdAt: true,
        updatedAt: true,
        sponsor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        _count: {
          select: {
            downline: true,
            lessonProgress: { where: { completed: true } },
          },
        },
      },
      orderBy: [{ mlmRole: 'desc' }, { createdAt: 'desc' }],
    });

    // Compute global MLM team KPIs
    const [totalTeam, activeCount, leaderCount, prospectCount] = await Promise.all([
      prisma.contact.count({
        where: {
          organizationId: auth.organizationId,
          mlmRole: { in: ['FILLEUL', 'ACTIF', 'LEADER'] },
        },
      }),
      prisma.contact.count({
        where: { organizationId: auth.organizationId, mlmRole: 'ACTIF' },
      }),
      prisma.contact.count({
        where: { organizationId: auth.organizationId, mlmRole: 'LEADER' },
      }),
      prisma.contact.count({
        where: { organizationId: auth.organizationId, mlmRole: 'PROSPECT' },
      }),
    ]);

    const serializedMembers = contacts.map((c) => ({
      id: c.id,
      firstName: c.firstName,
      lastName: c.lastName,
      displayName: [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Filleul Anonyme',
      email: c.email,
      phone: c.phone,
      mlmRole: c.mlmRole,
      sponsorId: c.sponsorId,
      stage: c.stage,
      sponsor: c.sponsor,
      directReferralsCount: c._count.downline,
      completedLessonsCount: c._count.lessonProgress,
      createdAt: c.createdAt.toISOString(),
    }));

    return NextResponse.json({
      ok: true,
      members: serializedMembers,
      kpis: {
        totalTeam,
        activeCount,
        leaderCount,
        prospectCount,
      },
    });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = UpdateNetworkSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, 'Paramètres invalides.');
    }

    const { contactId, mlmRole, sponsorId } = parsed.data;

    // 1. Verify contact exists in caller's organization
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId: auth.organizationId },
    });

    if (!contact) {
      return jsonError('CONTACT_NOT_FOUND', 404, 'Contact introuvable.');
    }

    // 2. Validate sponsor if being updated
    if (sponsorId !== undefined && sponsorId !== null) {
      // Guard 1: Anti self-sponsorship
      if (sponsorId === contactId) {
        return jsonError(
          'CANNOT_SPONSOR_SELF',
          422,
          'Un contact ne peut pas être son propre parrain.',
        );
      }

      // Guard 2: Sponsor must exist in the exact same organization
      const sponsor = await prisma.contact.findFirst({
        where: { id: sponsorId, organizationId: auth.organizationId },
      });

      if (!sponsor) {
        return jsonError('SPONSOR_NOT_FOUND', 404, 'Le parrain spécifié est introuvable.');
      }

      // Guard 3: Anti-cycle validation (sponsor cannot be a descendant of contact)
      const hasCycle = await wouldCreateCycle(auth.organizationId, contactId, sponsorId);
      if (hasCycle) {
        return jsonError(
          'CYCLE_DETECTED',
          422,
          'Attribution impossible : ce parrain est déjà un descendant du contact dans votre réseau.',
        );
      }
    }

    // 3. Apply updates
    const updated = await prisma.contact.update({
      where: { id: contactId },
      data: {
        ...(mlmRole ? { mlmRole } : {}),
        ...(sponsorId !== undefined ? { sponsorId } : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        sponsorId: true,
        sponsor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      contact: updated,
    });
  });
}
