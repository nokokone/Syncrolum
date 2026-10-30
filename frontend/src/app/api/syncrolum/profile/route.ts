// PATCH /api/syncrolum/profile — update the current user's own profile
// (currently just `name`). Email changes go through a separate flow that
// requires reverification and is out of scope for this endpoint.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120),
});

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: auth.user.sub },
      data: { name: parsed.data.name },
      select: { id: true, email: true, name: true },
    });
    return NextResponse.json({ ok: true, user });
  });
}
