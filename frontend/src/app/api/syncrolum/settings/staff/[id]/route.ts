export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  getStaffMember,
  updateStaffMember,
  deleteStaffMember,
  checkUserIsAdmin,
  SettingsNotFoundError,
} from '@/lib/server/settings/service';

const UpdateStaffSchema = z.object({
  phone: z.string().trim().max(50).optional().nullable(),
  extension: z.string().trim().max(20).optional().nullable(),
  avatarUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  role: z.enum(['ACCOUNT_ADMIN', 'ACCOUNT_USER', 'OWNER', 'ADMIN', 'MEMBER']).optional(),
  restrictToAssignedOnly: z.boolean().optional(),
  permissions: z.record(z.string(), z.any()).optional().nullable(),
  callVoicemailConfig: z.record(z.string(), z.any()).optional().nullable(),
  availabilityConfig: z.record(z.string(), z.any()).optional().nullable(),
  calendarConfig: z.record(z.string(), z.any()).optional().nullable(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const { id } = await params;
  try {
    const member = await getStaffMember(gate.organizationId, id);
    if (!member) return jsonError(404, 'Membre introuvable');
    return NextResponse.json({ member });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = UpdateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  // Seul le propriétaire de l'organisation peut nommer un autre OWNER :
  // un administrateur ne peut pas s'auto-promouvoir propriétaire.
  if (parsed.data.role === 'OWNER') {
    const org = await prisma.organization.findUnique({
      where: { id: gate.organizationId },
      select: { ownerId: true },
    });
    if (org?.ownerId !== gate.userId) {
      return jsonError(403, 'Seul le propriétaire peut attribuer le rôle OWNER');
    }
  }

  try {
    const updated = await updateStaffMember(gate.organizationId, id, {
      ...parsed.data,
      phone: parsed.data.phone ?? undefined,
      extension: parsed.data.extension ?? undefined,
      avatarUrl: parsed.data.avatarUrl ?? undefined,
      permissions: parsed.data.permissions ?? undefined,
      callVoicemailConfig: parsed.data.callVoicemailConfig ?? undefined,
      availabilityConfig: parsed.data.availabilityConfig ?? undefined,
      calendarConfig: parsed.data.calendarConfig ?? undefined,
    });
    return NextResponse.json({ success: true, member: updated });
  } catch (err: unknown) {
    if (err instanceof SettingsNotFoundError) return jsonError(404, err.message);
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de mettre à jour le membre',
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  const { id } = await params;
  try {
    await deleteStaffMember(gate.organizationId, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de supprimer le membre',
    );
  }
}
