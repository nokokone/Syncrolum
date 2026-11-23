export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { resendEmailOtp } from '@/lib/server/onboarding/service';

export async function POST(req: NextRequest) {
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
