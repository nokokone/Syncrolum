export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../_helpers';

const PlacementSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email(),
  phone: z.string().trim().optional(),
  parentId: z.string().min(1),
  leg: z.enum(['LEFT', 'RIGHT']),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = PlacementSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { firstName, lastName, email, phone, parentId, leg } = parsed.data;

    // Check if contact already exists
    let contact = await prisma.contact.findFirst({
      where: { organizationId: auth.organizationId, email },
    });

    if (contact) {
      contact = await prisma.contact.update({
        where: { id: contact.id },
        data: {
          mlmRole: 'ACTIF',
          sponsorId: parentId === 'root-leader' ? null : parentId,
          customFields: {
            binaryParentId: parentId,
            binaryLeg: leg,
            placedAt: new Date().toISOString(),
          },
        },
      });
    } else {
      contact = await prisma.contact.create({
        data: {
          organizationId: auth.organizationId,
          firstName,
          lastName,
          email,
          phone: phone ? phone : null,
          mlmRole: 'ACTIF',
          sponsorId: parentId === 'root-leader' ? null : parentId,
          customFields: {
            binaryParentId: parentId,
            binaryLeg: leg,
            placedAt: new Date().toISOString(),
          },
        },
      });
    }

    return NextResponse.json({
      ok: true,
      member: {
        id: contact.id,
        name: `${contact.firstName} ${contact.lastName}`.trim(),
        email: contact.email,
        phone: contact.phone,
        leg,
        parentId,
      },
    });
  });
}
