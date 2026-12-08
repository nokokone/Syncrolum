/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { verifyEmailOtp } from '@/lib/server/onboarding/service';

const VerifySchema = z.object({
  code: z.string().trim().min(6).max(10),
});

export async function POST(req: NextRequest) {
  // Fix E-03c : CSRF double-submit obligatoire sur mutation onboarding.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth(req.headers.get('authorization'));
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = VerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Code de vérification invalide (6 chiffres requis)' },
      { status: 400 },
    );
  }

  try {
    const userId = auth.user.id || auth.user.sub;
    const result = await verifyEmailOtp(userId, parsed.data.code);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Code de vérification invalide' },
      { status: 400 },
    );
  }
}
