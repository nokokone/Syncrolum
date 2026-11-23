export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { getAgencyTeam } from '@/lib/server/agency/service';
import { prisma } from '@/lib/server/prisma';

const AddMemberSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const team = await getAgencyTeam(auth.agencyId);
    return NextResponse.json({ team });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'GET_TEAM_ERROR' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = AddMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'INVALID_DATA' }, { status: 400 });
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: parsed.data.email,
          name: parsed.data.name || parsed.data.email.split('@')[0] || 'Member',
          status: 'ACTIVE',
        },
      });
    }

    // Find agency primary org
    const primaryOrg = await prisma.organization.findFirst({
      where: { agencyId: auth.agencyId },
    });

    if (primaryOrg) {
      await prisma.organizationMember.upsert({
        where: {
          organizationId_userId: {
            organizationId: primaryOrg.id,
            userId: user.id,
          },
        },
        update: { role: parsed.data.role },
        create: {
          organizationId: primaryOrg.id,
          userId: user.id,
          role: parsed.data.role,
        },
      });
    }

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'ADD_MEMBER_ERROR' }, { status: 400 });
  }
}
