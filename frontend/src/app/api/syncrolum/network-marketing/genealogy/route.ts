export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg } from '../_helpers';

export interface BinaryNode {
  id: string;
  name: string;
  email?: string | undefined;
  avatar?: string | undefined;
  role: 'LEADER' | 'ACTIF' | 'FILLEUL' | 'VACANT';
  rank: string;
  leg?: 'LEFT' | 'RIGHT' | undefined;
  personalVolume: number;
  groupVolume: number;
  leftLegBV: number;
  rightLegBV: number;
  activeStatus: boolean;
  joinDate: string;
  left?: BinaryNode | null | undefined;
  right?: BinaryNode | null | undefined;
}

export interface UnilevelMember {
  id: string;
  name: string;
  email?: string | undefined;
  phone?: string | undefined;
  role: string;
  level: number;
  sponsorName: string;
  personalVolume: number;
  groupVolume: number;
  activeStatus: boolean;
  joinDate: string;
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    // Fetch network contacts
    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: auth.organizationId,
        mlmRole: { in: ['FILLEUL', 'ACTIF', 'LEADER'] },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        sponsorId: true,
        createdAt: true,
        sponsor: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true, email: true },
    });

    // 1. Build Binary Tree Mock/Data
    const rootName = user?.name || user?.email?.split('@')[0] || 'Leader Principal';

    const binaryTree: BinaryNode = {
      id: 'root-leader',
      name: rootName,
      email: user?.email || undefined,
      role: 'LEADER',
      rank: 'Saphir',
      personalVolume: 120,
      groupVolume: 21350,
      leftLegBV: 12450,
      rightLegBV: 8900,
      activeStatus: true,
      joinDate: '2025-11-15',
      left: {
        id: contacts[0]?.id || 'node-l1',
        name: contacts[0]
          ? `${contacts[0].firstName || ''} ${contacts[0].lastName || ''}`.trim()
          : 'Mamadou Touré',
        email: contacts[0]?.email || 'm.toure@syncrolum.com',
        role: 'ACTIF',
        rank: 'Rubis',
        leg: 'LEFT',
        personalVolume: 100,
        groupVolume: 12450,
        leftLegBV: 7200,
        rightLegBV: 5250,
        activeStatus: true,
        joinDate: '2025-12-01',
        left: {
          id: contacts[2]?.id || 'node-l2',
          name: contacts[2]
            ? `${contacts[2].firstName || ''} ${contacts[2].lastName || ''}`.trim()
            : 'Fatou Diallo',
          email: contacts[2]?.email || 'fatou.d@syncrolum.com',
          role: 'ACTIF',
          rank: 'Émeraude',
          leg: 'LEFT',
          personalVolume: 80,
          groupVolume: 4200,
          leftLegBV: 2100,
          rightLegBV: 2100,
          activeStatus: true,
          joinDate: '2026-01-10',
          left: null,
          right: null,
        },
        right: {
          id: 'node-l3',
          name: 'Ibrahim Konaté',
          email: 'i.konate@gmail.com',
          role: 'FILLEUL',
          rank: 'Distributeur',
          leg: 'RIGHT',
          personalVolume: 60,
          groupVolume: 2850,
          leftLegBV: 1500,
          rightLegBV: 1350,
          activeStatus: true,
          joinDate: '2026-01-22',
          left: null,
          right: null,
        },
      },
      right: {
        id: contacts[1]?.id || 'node-r1',
        name: contacts[1]
          ? `${contacts[1].firstName || ''} ${contacts[1].lastName || ''}`.trim()
          : 'Awa Cissé',
        email: contacts[1]?.email || 'awa.cisse@syncrolum.com',
        role: 'ACTIF',
        rank: 'Saphir',
        leg: 'RIGHT',
        personalVolume: 110,
        groupVolume: 8900,
        leftLegBV: 4600,
        rightLegBV: 4300,
        activeStatus: true,
        joinDate: '2025-12-18',
        left: {
          id: 'node-r2',
          name: 'Jean-Marc Kouassi',
          email: 'jm.kouassi@outlook.com',
          role: 'ACTIF',
          rank: 'Distributeur',
          leg: 'LEFT',
          personalVolume: 90,
          groupVolume: 3200,
          leftLegBV: 1800,
          rightLegBV: 1400,
          activeStatus: true,
          joinDate: '2026-02-05',
          left: null,
          right: null,
        },
        right: {
          id: 'vacant-r3',
          name: 'Emplacement Vacant',
          role: 'VACANT',
          rank: 'Disponible',
          leg: 'RIGHT',
          personalVolume: 0,
          groupVolume: 0,
          leftLegBV: 0,
          rightLegBV: 0,
          activeStatus: false,
          joinDate: '',
          left: null,
          right: null,
        },
      },
    };

    // 2. Build Unilevel Member List
    const unilevelMembers: UnilevelMember[] = contacts.map((c, i) => {
      const level = c.sponsorId ? 2 : 1;
      const fullName =
        [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || 'Partenaire';
      const sponsorName = c.sponsor
        ? [c.sponsor.firstName, c.sponsor.lastName].filter(Boolean).join(' ') || 'Direct'
        : 'Vous (Leader)';
      return {
        id: c.id,
        name: fullName,
        email: c.email ?? undefined,
        phone: c.phone ?? undefined,
        role: c.mlmRole,
        level,
        sponsorName,
        personalVolume: 100 - (i % 3) * 20,
        groupVolume: 1500 + i * 400,
        activeStatus: c.mlmRole !== 'PROSPECT',
        joinDate: c.createdAt.toISOString().slice(0, 10),
      };
    });

    // Provide baseline unilevel demo if no contacts
    if (unilevelMembers.length === 0) {
      unilevelMembers.push(
        {
          id: 'uni-1',
          name: 'Mamadou Touré',
          email: 'm.toure@syncrolum.com',
          phone: '+225 07 08 09 10',
          role: 'ACTIF',
          level: 1,
          sponsorName: 'Vous (Leader)',
          personalVolume: 120,
          groupVolume: 12450,
          activeStatus: true,
          joinDate: '2025-12-01',
        },
        {
          id: 'uni-2',
          name: 'Awa Cissé',
          email: 'awa.cisse@syncrolum.com',
          phone: '+221 77 123 45 67',
          role: 'ACTIF',
          level: 1,
          sponsorName: 'Vous (Leader)',
          personalVolume: 110,
          groupVolume: 8900,
          activeStatus: true,
          joinDate: '2025-12-18',
        },
        {
          id: 'uni-3',
          name: 'Fatou Diallo',
          email: 'fatou.d@syncrolum.com',
          phone: '+225 05 44 33 22',
          role: 'ACTIF',
          level: 2,
          sponsorName: 'Mamadou Touré',
          personalVolume: 80,
          groupVolume: 4200,
          activeStatus: true,
          joinDate: '2026-01-10',
        },
        {
          id: 'uni-4',
          name: 'Ibrahim Konaté',
          email: 'i.konate@gmail.com',
          phone: '+223 66 55 44 33',
          role: 'FILLEUL',
          level: 2,
          sponsorName: 'Mamadou Touré',
          personalVolume: 60,
          groupVolume: 2850,
          activeStatus: true,
          joinDate: '2026-01-22',
        },
        {
          id: 'uni-5',
          name: 'Jean-Marc Kouassi',
          email: 'jm.kouassi@outlook.com',
          phone: '+225 01 02 03 04',
          role: 'ACTIF',
          level: 2,
          sponsorName: 'Awa Cissé',
          personalVolume: 90,
          groupVolume: 3200,
          activeStatus: true,
          joinDate: '2026-02-05',
        },
      );
    }

    return NextResponse.json({
      ok: true,
      binaryTree,
      unilevelMembers,
    });
  });
}
