export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { listAgencySnapshots, captureAccountSnapshot } from '@/lib/server/agency/service';

const CreateSnapshotSchema = z.object({
  name: z.string().trim().min(2).max(100),
  sourceOrganizationId: z.string().min(1),
  category: z.enum(['OWN', 'IMPORTED', 'SHARED', 'TEMPLATE']).optional(),
  industry: z.string().optional(),
  selectedAssets: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const url = new URL(req.url);
  const category = url.searchParams.get('category') || undefined;

  try {
    const snapshots = await listAgencySnapshots(auth.agencyId, category);
    return NextResponse.json({ snapshots });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'LIST_SNAPSHOTS_ERROR' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = CreateSnapshotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }

    const snapshot = await captureAccountSnapshot(
      auth.agencyId,
      parsed.data.sourceOrganizationId,
      parsed.data,
    );

    return NextResponse.json({ success: true, snapshot }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CAPTURE_ERROR' }, { status: 400 });
  }
}
