export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { listProspectAccounts, createProspectAccount } from '@/lib/server/agency/service';

const CreateProspectSchema = z.object({
  businessName: z.string().trim().min(2),
  contactFirstName: z.string().optional(),
  contactLastName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  website: z.string().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const url = new URL(req.url);
  const search = url.searchParams.get('search') || undefined;

  try {
    const prospects = await listProspectAccounts(auth.agencyId, search);
    return NextResponse.json({ prospects });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'LIST_PROSPECTS_ERROR' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = CreateProspectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }

    const prospect = await createProspectAccount(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, prospect }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CREATE_PROSPECT_ERROR' }, { status: 400 });
  }
}
