/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { switchUserContext } from '@/lib/server/agency/service';
import { ACTIVE_ORG_COOKIE, AGENCY_MODE_COOKIE } from '@/lib/server/agency/auth';

const SwitchSchema = z.object({
  target: z.enum(['AGENCY', 'SUB_ACCOUNT']),
  subAccountId: z.string().optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  // Fix E-03c : CSRF double-submit obligatoire sur switch de contexte.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = SwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_REQUEST', details: parsed.error.format() },
        { status: 400 },
      );
    }

    const result = await switchUserContext(
      auth.user.sub,
      parsed.data.target,
      parsed.data.subAccountId,
    );

    const response = NextResponse.json({ success: true, ...result });

    if (result.target === 'AGENCY') {
      response.cookies.set(AGENCY_MODE_COOKIE, 'true', {
        path: '/',
        httpOnly: false,
        sameSite: 'lax',
      });
      if (result.primaryOrgId) {
        response.cookies.set(ACTIVE_ORG_COOKIE, result.primaryOrgId, {
          path: '/',
          httpOnly: false,
          sameSite: 'lax',
        });
      }
    } else if (result.subAccountId) {
      response.cookies.set(AGENCY_MODE_COOKIE, 'false', {
        path: '/',
        httpOnly: false,
        sameSite: 'lax',
      });
      response.cookies.set(ACTIVE_ORG_COOKIE, result.subAccountId, {
        path: '/',
        httpOnly: false,
        sameSite: 'lax',
      });
    }

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'SWITCH_ERROR' }, { status: 400 });
  }
}
