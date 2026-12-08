/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { resendEmailOtp } from '@/lib/server/onboarding/service';

export async function POST(req: NextRequest) {
  // Fix E-03c : CSRF double-submit obligatoire sur mutation onboarding.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth(req.headers.get('authorization'));
  if (auth instanceof NextResponse) return auth;

  try {
    const userId = auth.user.id || auth.user.sub;
    const result = await resendEmailOtp(userId);
    return NextResponse.json(result);
  } catch (err: any) {
    const isRateLimit = err?.message?.includes('patienter');
    return NextResponse.json(
      { error: err?.message || 'Erreur lors du renvoi du code' },
      { status: isRateLimit ? 429 : 400 },
    );
  }
}
