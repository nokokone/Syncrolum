export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { planLimitErrorResponse } from '@/lib/server/middleware/require-capability';
import {
  listAgencySubAccounts,
  createAgencySubAccount,
  performSubAccountAction,
} from '@/lib/server/agency/service';

const CreateSubAccountSchema = z.object({
  name: z.string().trim().min(2).max(120),
  businessNiche: z.string().optional(),
  accountType: z.enum(['CLIENT', 'AGENCY_OWN']).optional(),
  billingMode: z.enum(['REGULAR', 'SAAS']).optional(),
  saasPlanId: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  userLimit: z.number().int().positive().optional(),
  contactLimit: z.number().int().positive().optional(),
  includeSampleData: z.boolean().optional(),
  snapshotId: z.string().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const url = new URL(req.url);
  const search = url.searchParams.get('search') || undefined;
  const showAgencyOwn = url.searchParams.get('showAgencyOwn') !== 'false';
  const status = url.searchParams.get('status') || undefined;
  const sortBy = (url.searchParams.get('sortBy') as any) || 'createdAt';

  try {
    const subAccounts = await listAgencySubAccounts(auth.agencyId, {
      search,
      showAgencyOwn,
      status,
      sortBy,
    });
    return NextResponse.json({ subAccounts });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'LIST_ERROR' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = CreateSubAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }

    const subAccount = await createAgencySubAccount(auth.agencyId, auth.userId, parsed.data);
    return NextResponse.json({ success: true, subAccount }, { status: 201 });
  } catch (err: any) {
    const denied = planLimitErrorResponse(err);
    if (denied) return denied;
    return NextResponse.json({ error: err.message || 'CREATE_ERROR' }, { status: 400 });
  }
}
