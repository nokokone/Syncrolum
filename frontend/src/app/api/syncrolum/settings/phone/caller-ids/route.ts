export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { listVerifiedCallerIds, createVerifiedCallerId } from '@/lib/server/phone/service';

const CallerIdSchema = z.object({
  phoneNumber: z.string().trim().min(5, 'Numéro de téléphone requis'),
  friendlyName: z.string().trim().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const callerIds = await listVerifiedCallerIds(auth.organizationId);
    return NextResponse.json({ callerIds });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) ||
        'Erreur lors de la récupération des Caller IDs',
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

  const parsed = CallerIdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const callerId = await createVerifiedCallerId(
      auth.organizationId,
      parsed.data.phoneNumber,
      parsed.data.friendlyName,
    );
    return NextResponse.json({ success: true, callerId }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur lors de l’ajout du Caller ID',
      500,
    );
  }
}
