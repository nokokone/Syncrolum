export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { updatePhoneNumber, deletePhoneNumber } from '@/lib/server/phone/service';

const UpdateSchema = z.object({
  friendlyName: z.string().trim().optional(),
  forwardingNumber: z.string().trim().optional().nullable(),
  callTimeoutSec: z.number().int().min(5).max(120).optional(),
  whisperMessage: z.string().trim().optional().nullable(),
  callRecordingEnabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Corps JSON invalide', 400);
  }

  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const updated = await updatePhoneNumber(auth.organizationId, id, parsed.data);
    return NextResponse.json({ success: true, number: updated });
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur lors de la mise à jour du numéro',
      500,
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserAndOrg(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  try {
    const result = await deletePhoneNumber(auth.organizationId, id);
    return NextResponse.json(result);
  } catch (err: unknown) {
    return jsonError(
      (err instanceof Error ? err.message : undefined) || 'Erreur lors de la suppression du numéro',
      500,
    );
  }
}
