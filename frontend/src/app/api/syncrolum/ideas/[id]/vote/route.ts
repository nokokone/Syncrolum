/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { toggleIdeaVote } from '@/lib/server/marketplace/service';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Fix E-03c : CSRF double-submit obligatoire sur vote.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;
  const { id } = await params;

  try {
    const result = await toggleIdeaVote(id, userId);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erreur lors du vote.' }, { status: 400 });
  }
}
