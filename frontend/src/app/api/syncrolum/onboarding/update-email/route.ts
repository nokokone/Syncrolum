/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { updateOnboardingEmail } from '@/lib/server/onboarding/service';

const UpdateEmailSchema = z.object({
  email: z.string().trim().email('Adresse email invalide'),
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

  const parsed = UpdateEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Adresse email invalide' }, { status: 400 });
  }

  try {
    const userId = auth.user.id || auth.user.sub;
    const result = await updateOnboardingEmail(userId, parsed.data.email);
    return NextResponse.json(result);
  } catch (err: any) {
    const isConflict = err?.message?.includes('déjà utilisée');
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la modification de l’email' },
      { status: isConflict ? 409 : 400 },
    );
  }
}
