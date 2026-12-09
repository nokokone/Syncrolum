export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { listPhoneNumbers, buyPhoneNumber } from '@/lib/server/phone/service';

const BuySchema = z.object({
  e164Number: z.string().trim().min(5, 'Numéro de téléphone invalide'),
  countryCode: z.string().trim().min(2).max(4),
  friendlyName: z.string().trim().optional(),
  numberType: z.enum(['LOCAL', 'MOBILE', 'TOLL_FREE']).optional(),
  capabilities: z.array(z.enum(['VOICE', 'SMS', 'MMS'])).optional(),
  forwardingNumber: z.string().trim().optional(),
  callTimeoutSec: z.number().int().min(5).max(120).optional(),
  whisperMessage: z.string().trim().optional(),
  callRecordingEnabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query') || undefined;
  const type = searchParams.get('type') || undefined;
  const status = searchParams.get('status') || undefined;

  try {
    const numbers = await listPhoneNumbers(auth.organizationId, { query, type, status });
    return NextResponse.json({ numbers });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la récupération des numéros',
      500,
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Corps JSON invalide', 400);
  }

  const parsed = BuySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const number = await buyPhoneNumber(auth.organizationId, parsed.data);
    return NextResponse.json({ success: true, number }, { status: 201 });
  } catch (err: unknown) {
    const isConflict = (err instanceof Error ? err.message : undefined)?.includes('déjà');
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur lors de l’achat du numéro',
      isConflict ? 409 : 500,
    );
  }
}
