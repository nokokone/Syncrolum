/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { updateOnboardingStepData } from '@/lib/server/onboarding/service';

const StepPayloadSchema = z.object({
  step: z.number().int().min(3).max(9),
  data: z.record(z.string(), z.any()),
});

export async function PATCH(req: NextRequest) {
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

  const parsed = StepPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données d’étape invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const userId = auth.user.id || auth.user.sub;
    const result = await updateOnboardingStepData(userId, parsed.data.step, parsed.data.data);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de l’enregistrement de l’étape' },
      { status: 400 },
    );
  }
}
