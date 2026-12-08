/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { setOnboardingPassword } from '@/lib/server/onboarding/service';

const PasswordSchema = z.object({
  password: z
    .string()
    .min(8, 'Le mot de passe doit comporter au moins 8 caractères')
    .refine((val) => /[a-z]/.test(val), { message: 'Doit contenir une minuscule' })
    .refine((val) => /[A-Z]/.test(val), { message: 'Doit contenir une majuscule' })
    .refine((val) => /[0-9]/.test(val), { message: 'Doit contenir un chiffre' })
    .refine((val) => /[^a-zA-Z0-9]/.test(val), { message: 'Doit contenir un caractère spécial' }),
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

  const parsed = PasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const userId = auth.user.id || auth.user.sub;
    const result = await setOnboardingPassword(userId, parsed.data.password);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la configuration du mot de passe' },
      { status: 400 },
    );
  }
}
