export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { requireAgencyCapability } from '@/lib/server/middleware/require-capability';
import {
  getAgencySubAccountDetail,
  updateAgencySubAccount,
  performSubAccountAction,
} from '@/lib/server/agency/service';

const UpdateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  legalName: z.string().optional(),
  businessNiche: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  userLimit: z.number().int().optional(),
  contactLimit: z.number().int().optional(),
  rebillingEnabled: z.boolean().optional(),
  enabledFeatures: z.any().optional(),
  calendarSettings: z.any().optional(),
  callSettings: z.any().optional(),
  dedupSettings: z.any().optional(),
  action: z.enum(['PAUSE', 'RESUME', 'TRANSFER', 'MARK_AS_AGENCY_OWN', 'DELETE']).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const subAccount = await getAgencySubAccountDetail(auth.agencyId, id);
    return NextResponse.json({ subAccount });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'NOT_FOUND' }, { status: 404 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }

    // Activer la refacturation d'un sous-compte demande le plan Scale /
    // SaaS Pro, comme les routes reselling et saas-plans.
    if (parsed.data.rebillingEnabled === true) {
      const gate = await requireAgencyCapability(auth.agencyId, 'CAN_REBILL_SUBACCOUNTS');
      if (gate instanceof NextResponse) return gate;
    }

    if (parsed.data.action) {
      const result = await performSubAccountAction(
        auth.agencyId,
        id,
        parsed.data.action,
        parsed.data,
      );
      return NextResponse.json({ success: true, result });
    }

    const updated = await updateAgencySubAccount(auth.agencyId, id, parsed.data);
    return NextResponse.json({ success: true, subAccount: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'UPDATE_ERROR' }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const result = await performSubAccountAction(auth.agencyId, id, 'DELETE');
    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'DELETE_ERROR' }, { status: 400 });
  }
}
