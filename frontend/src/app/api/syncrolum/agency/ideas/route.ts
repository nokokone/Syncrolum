/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { listFeatureIdeas, createFeatureIdea } from '@/lib/server/agency/service';

const CreateIdeaSchema = z.object({
  board: z.string().trim().min(2),
  title: z.string().trim().min(3),
  details: z.string().trim().min(5),
});

export async function GET(req: NextRequest): Promise<Response> {
  const url = new URL(req.url);
  const board = url.searchParams.get('board') || undefined;
  const status = url.searchParams.get('status') || undefined;

  try {
    const ideas = await listFeatureIdeas(board, status);
    return NextResponse.json({ ideas });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'GET_IDEAS_ERROR' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  // Fix E-03c : CSRF double-submit obligatoire sur mutation agency ideas.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = CreateIdeaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'INVALID_DATA' }, { status: 400 });
    }

    const idea = await createFeatureIdea(auth.user.sub, parsed.data);
    return NextResponse.json({ success: true, idea }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CREATE_IDEA_ERROR' }, { status: 400 });
  }
}
