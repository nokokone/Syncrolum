export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  listStaffMembers,
  createStaffMember,
  checkUserIsAdmin,
} from '@/lib/server/settings/service';

const CreateStaffSchema = z.object({
  email: z.string().trim().email(),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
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

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const url = new URL(req.url);
  const search = url.searchParams.get('search') || undefined;
  const role = url.searchParams.get('role') || undefined;
  const userType = url.searchParams.get('userType') || undefined;

  try {
    const members = await listStaffMembers(gate.organizationId, { search, role, userType });
    return NextResponse.json({ members });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = CreateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const member = await createStaffMember(gate.organizationId, {
      ...parsed.data,
      phone: parsed.data.phone ?? undefined,
      extension: parsed.data.extension ?? undefined,
      avatarUrl: parsed.data.avatarUrl ?? undefined,
      permissions: parsed.data.permissions ?? undefined,
      callVoicemailConfig: parsed.data.callVoicemailConfig ?? undefined,
      availabilityConfig: parsed.data.availabilityConfig ?? undefined,
      calendarConfig: parsed.data.calendarConfig ?? undefined,
    });
    return NextResponse.json({ success: true, member }, { status: 201 });
  } catch (err: unknown) {
    return jsonError(
      400,
      (err instanceof Error ? err.message : undefined) || 'Impossible de créer le membre',
    );
  }
}
