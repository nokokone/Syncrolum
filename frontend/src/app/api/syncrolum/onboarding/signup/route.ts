export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { processSignup } from '@/lib/server/onboarding/service';

const SignupSchema = z.object({
  companyName: z.string().trim().min(2, 'Le nom de l’entreprise est requis'),
  fullName: z.string().trim().min(2, 'Le nom complet est requis'),
  email: z.string().trim().email('Adresse email invalide'),
  phone: z.string().trim().optional(),
  plan: z.enum(['STARTER', 'UNLIMITED', 'PRO']).default('STARTER'),
  paymentMethod: z.enum(['STRIPE', 'SASPAY', 'MOBILE_MONEY', 'TRIAL']).default('TRIAL'),
  acceptedTerms: z.boolean().refine((val) => val === true, {
    message: 'Vous devez accepter les conditions générales d’utilisation',
  }),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const result = await processSignup(parsed.data);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    const isConflict = err?.message?.includes('existe déjà');
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de l’inscription' },
      { status: isConflict ? 409 : 500 },
    );
  }
}
