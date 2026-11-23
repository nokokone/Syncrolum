export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { getOnboardingState } from '@/lib/server/onboarding/service';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req.headers.get('authorization'));
  if (auth instanceof NextResponse) return auth;

  try {
    const userId = auth.user.id || auth.user.sub;
    const state = await getOnboardingState(userId);
    return NextResponse.json(state);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la récupération de l’état' },
      { status: 500 },
    );
  }
}
