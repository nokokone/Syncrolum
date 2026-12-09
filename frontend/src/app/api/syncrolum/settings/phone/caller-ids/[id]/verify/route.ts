export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { verifyCallerIdOtp } from '@/lib/server/phone/service';

const VerifySchema = z.object({
  code: z.string().trim().min(4).max(8),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Corps JSON invalide', 400);
  }

  const parsed = VerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const callerId = await verifyCallerIdOtp(auth.organizationId, id, parsed.data.code);
    return NextResponse.json({ success: true, callerId });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur de vérification OTP',
      400,
    );
  }
}
