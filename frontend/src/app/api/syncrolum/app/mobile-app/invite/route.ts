export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { sendMobileAppInvitations } from '@/lib/server/mobile-app/service';

const InviteSchema = z.object({
  memberIds: z.array(z.string().trim().min(1)).min(1, 'Sélectionnez au moins un membre'),
});

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Corps JSON invalide', 400);
  }

  const parsed = InviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const result = await sendMobileAppInvitations(auth.organizationId, parsed.data.memberIds);
    return NextResponse.json(result);
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur lors de l’envoi des invitations',
      400,
    );
  }
}
