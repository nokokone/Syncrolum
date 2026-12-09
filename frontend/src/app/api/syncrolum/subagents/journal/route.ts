export const runtime = 'nodejs';

// GET /api/syncrolum/subagents/journal — derives a sous-agents marchands
// journal from CRM contacts with role ACTIF or LEADER (those who have
// activated a Smart POS or run a certified shop). The server does not
// have a dedicated SubAgent / Shop / Kit model yet, so the derived DTO
// mirrors what the UI displays, and the client falls back to its curated
// Yopougon demo (12 agents) when the org has no real active contacts.
//
// Multi-tenant safety: requireUserAndOrg (needCsrf:false on GET).

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export type SubAgentStatus = 'active' | 'onboarding' | 'kit-delivered' | 'late';

export interface SubAgentDTO {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  mlmRole: 'ACTIF' | 'LEADER';
  stage: string | null;
  shopId: string;
  zoneHint: string | null;
  kitDelivered: boolean;
  posTx: number;
  posVolumeFcfa: number;
  status: SubAgentStatus;
  updatedAt: string;
}

export interface SubAgentsJournalResponse {
  ok: true;
  agents: SubAgentDTO[];
  kpis: {
    activeCount: number;
    totalAgents: number;
    kitsDelivered: number;
    kitsTotal: number;
    certifiedShops: number;
    posVolumeFcfa: number;
  };
}

/** Maps CRM state into the SubAgent status enum used by the UI. */
function statusFromState(stage: string | null, role: string): SubAgentStatus {
  if (role === 'LEADER') return 'active';
  switch (stage) {
    case 'WON':
      return 'active';
    case 'PROPOSAL':
    case 'QUALIFIED':
      return 'kit-delivered';
    case 'CONTACTED':
      return 'onboarding';
    case 'LOST':
      return 'late';
    case 'NEW':
      return 'onboarding';
    default:
      return 'kit-delivered';
  }
}

function initialsFor(firstName: string | null, lastName: string | null): string {
  const f = (firstName ?? '').trim()[0] ?? 'X';
  const l = (lastName ?? '').trim()[0] ?? 'X';
  return `${f}${l}`.toUpperCase();
}

/** Short ARTCI-style shop id `#RZ-CI-XX-NN` derived from the contact id. */
function shopIdFor(firstName: string | null, lastName: string | null, contactId: string): string {
  const letters = initialsFor(firstName, lastName);
  // Last 2 visible chars of the uuid, upper-cased, as a short serial.
  const serial = contactId.replace(/-/g, '').slice(-2).toUpperCase();
  return `#RZ-CI-${letters}-${serial}`;
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: auth.organizationId,
        mlmRole: { in: ['ACTIF', 'LEADER'] },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mlmRole: true,
        stage: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 40,
    });

    const agents: SubAgentDTO[] = contacts.map((c) => {
      const status = statusFromState(c.stage, c.mlmRole);
      // Kit is considered delivered for every state except `late`.
      const kitDelivered = status !== 'late';
      // No Order linkage yet → zero volume; the UI's demo fallback keeps
      // the activity row populated until we add that join.
      const posTx = 0;
      const posVolumeFcfa = 0;
      return {
        id: c.id,
        name: [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Sous-agent anonyme',
        firstName: c.firstName,
        lastName: c.lastName,
        phone: c.phone,
        email: c.email,
        mlmRole: c.mlmRole as SubAgentDTO['mlmRole'],
        stage: c.stage,
        shopId: shopIdFor(c.firstName, c.lastName, c.id),
        zoneHint: null,
        kitDelivered,
        posTx,
        posVolumeFcfa,
        status,
        updatedAt: c.updatedAt.toISOString(),
      };
    });

    const activeCount = agents.filter((a) => a.status === 'active').length;
    const kitsDelivered = agents.filter((a) => a.kitDelivered).length;
    const certifiedShops = agents.filter((a) => a.status === 'active').length;
    const posVolumeFcfa = agents.reduce((sum, a) => sum + a.posVolumeFcfa, 0);

    const body: SubAgentsJournalResponse = {
      ok: true,
      agents,
      kpis: {
        activeCount,
        totalAgents: agents.length,
        kitsDelivered,
        kitsTotal: agents.length,
        certifiedShops,
        posVolumeFcfa,
      },
    };
    return NextResponse.json(body);
  });
}
