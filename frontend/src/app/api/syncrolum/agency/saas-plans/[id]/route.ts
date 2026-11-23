export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { updateSaasPlan, deleteSaasPlan } from '@/lib/server/agency/service';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const plan = await updateSaasPlan(auth.agencyId, id, body);
    return NextResponse.json({ success: true, plan });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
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
    await deleteSaasPlan(auth.agencyId, id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
