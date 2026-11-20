export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const calendar = await prisma.calendar.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!calendar) return jsonError('CALENDAR_NOT_FOUND', 404);

    const token = `ot_${crypto.randomBytes(8).toString('hex')}`;
    const link = await prisma.calendarOneTimeLink.create({
      data: {
        calendarId: calendar.id,
        token,
      },
    });

    return NextResponse.json({ ok: true, token: link.token }, { status: 201 });
  });
}
