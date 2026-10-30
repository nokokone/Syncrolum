// GET /api/syncrolum/my-orgs - list every org the current user can access,
// grouped by kind (PRIMARY first, then SUB_ACCOUNT) so the switcher can
// render agencies on top with their sub-accounts nested below.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/server/prisma';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { ACTIVE_ORG_COOKIE } from '../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;
    const userId = auth.user.sub;

    const [owned, memberships] = await Promise.all([
      prisma.organization.findMany({
        where: { ownerId: userId },
        orderBy: [{ kind: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          slug: true,
          kind: true,
          parentOrganizationId: true,
          plan: true,
        },
      }),
      prisma.organizationMember.findMany({
        where: { userId },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
              kind: true,
              parentOrganizationId: true,
              ownerId: true,
              plan: true,
            },
          },
        },
      }),
    ]);

    const byId = new Map<
      string,
      {
        id: string;
        name: string;
        slug: string;
        kind: string;
        parentOrganizationId: string | null;
        plan: string;
        role: 'OWNER' | 'MEMBER';
      }
    >();
    for (const o of owned) {
      byId.set(o.id, { ...o, role: 'OWNER' });
    }
    for (const m of memberships) {
      if (!byId.has(m.organization.id)) {
        byId.set(m.organization.id, {
          id: m.organization.id,
          name: m.organization.name,
          slug: m.organization.slug,
          kind: m.organization.kind,
          parentOrganizationId: m.organization.parentOrganizationId,
          plan: m.organization.plan,
          role: m.organization.ownerId === userId ? 'OWNER' : 'MEMBER',
        });
      }
    }

    // Sub-accounts the user can reach through agency mode:
    //   - All children of a PRIMARY org the user owns (implicit full access).
    //   - Children explicitly whitelisted via OrganizationMember.allowedSubAccountIds
    //     for memberships in a PRIMARY org the user is a member of.
    const ownedPrimaryIds = owned.filter((o) => o.kind === 'PRIMARY').map((o) => o.id);
    if (ownedPrimaryIds.length > 0) {
      const children = await prisma.organization.findMany({
        where: {
          parentOrganizationId: { in: ownedPrimaryIds },
          kind: 'SUB_ACCOUNT',
        },
        select: {
          id: true,
          name: true,
          slug: true,
          kind: true,
          parentOrganizationId: true,
          plan: true,
        },
      });
      for (const c of children) {
        if (!byId.has(c.id)) byId.set(c.id, { ...c, role: 'OWNER' });
      }
    }

    // Collect allowed sub-account ids from memberships in PRIMARY orgs.
    const primaryMembershipAllowed = memberships
      .filter((m) => m.organization.kind === 'PRIMARY' && m.organization.ownerId !== userId)
      .flatMap((m) => m.allowedSubAccountIds);
    if (primaryMembershipAllowed.length > 0) {
      const whitelisted = await prisma.organization.findMany({
        where: {
          id: { in: primaryMembershipAllowed },
          kind: 'SUB_ACCOUNT',
        },
        select: {
          id: true,
          name: true,
          slug: true,
          kind: true,
          parentOrganizationId: true,
          plan: true,
        },
      });
      for (const w of whitelisted) {
        if (!byId.has(w.id)) byId.set(w.id, { ...w, role: 'MEMBER' });
      }
    }

    const cookieStore = await cookies();
    const activeOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value ?? null;
    const items = Array.from(byId.values()).sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'PRIMARY' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({ items, activeOrgId });
  });
}
