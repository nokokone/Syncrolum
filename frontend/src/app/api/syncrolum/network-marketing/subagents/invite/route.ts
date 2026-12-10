export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';

const InviteSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().optional(),
  zoneHint: z.string().trim().max(120).optional(),
  shopHint: z.string().trim().max(120).optional(),
  kitRequested: z.boolean().optional(),
});

export interface InviteSubAgentResponse {
  ok: true;
  agent: {
    id: string;
    name: string;
    phone: string | null;
    mlmRole: 'ACTIF';
    zoneHint: string | null;
    shopHint: string | null;
    kitRequested: boolean;
    createdAt: string;
  };
  message: string;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = InviteSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const customFields: Prisma.InputJsonValue = {
      ...(data.zoneHint ? { zoneHint: data.zoneHint } : {}),
      ...(data.shopHint ? { shopHint: data.shopHint } : {}),
      kitRequested: data.kitRequested ?? true,
      kitDelivered: false,
      invitedByUserId: auth.userId,
      invitedAt: new Date().toISOString(),
    };

    const contact = await prisma.contact.create({
      data: {
        organizationId: auth.organizationId,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email ?? null,
        mlmRole: 'ACTIF',
        source: 'mlm-subagent-invite',
        customFields,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
      },
    });

    const name = `${contact.firstName ?? ''} ${contact.lastName ?? ''}`.trim();
    const response: InviteSubAgentResponse = {
      ok: true,
      agent: {
        id: contact.id,
        name,
        phone: contact.phone,
        mlmRole: 'ACTIF',
        zoneHint: data.zoneHint ?? null,
        shopHint: data.shopHint ?? null,
        kitRequested: data.kitRequested ?? true,
        createdAt: contact.createdAt.toISOString(),
      },
      message: `${name} invité comme sous-agent · kit ${data.kitRequested === false ? 'non demandé' : 'demandé'}`,
    };
    return NextResponse.json(response);
  });
}
