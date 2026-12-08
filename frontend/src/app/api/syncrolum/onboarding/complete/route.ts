/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { completeOnboarding } from '@/lib/server/onboarding/service';

const CompleteSchema = z.object({
  existingPlatforms: z.array(z.string()).optional(),
  skip: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  // Fix E-03c : CSRF double-submit obligatoire sur mutation onboarding.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth(req.headers.get('authorization'));
  if (auth instanceof NextResponse) return auth;

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    // Empty body is allowed for skip or default completion
    body = {};
  }

  const parsed = CompleteSchema.safeParse(body);
  const data = parsed.success ? parsed.data : {};

  try {
    const userId = auth.user.id || auth.user.sub;
    const result = await completeOnboarding(userId, data);

    // Set active-org cookie for smooth landing
    if (result.organizationId) {
      const cookieStore = await cookies();
      const cookiePrefix = process.env.COOKIE_PREFIX || 'syncrolum';
      cookieStore.set(`${cookiePrefix}-active-org`, result.organizationId, {
        path: '/',
        httpOnly: false,
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60,
      });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la finalisation de l’onboarding' },
      { status: 500 },
    );
  }
}
