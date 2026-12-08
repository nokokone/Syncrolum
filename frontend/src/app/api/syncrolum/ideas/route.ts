/* eslint-disable @typescript-eslint/no-explicit-any -- pre-existing catch(err: any) in error branches. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { getIdeaBoardsAndPosts, createIdeaPost } from '@/lib/server/marketplace/service';

const CreateIdeaSchema = z.object({
  boardKey: z.string().trim().min(2),
  title: z.string().trim().min(3),
  details: z.string().trim().min(10),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;

  const url = new URL(req.url);
  const boardKey = url.searchParams.get('boardKey') || undefined;
  const status = url.searchParams.get('status') || undefined;
  const sort = (url.searchParams.get('sort') as 'TRENDING' | 'NEWEST' | 'TOP') || 'TRENDING';

  try {
    const data = await getIdeaBoardsAndPosts({
      boardKey,
      status,
      sort,
      userId,
    });
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la récupération des idées.' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  // Fix E-03c : CSRF double-submit obligatoire sur mutation ideas.
  const csrf = verifyCsrf(req);
  if (csrf) return csrf;
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const userId = auth.user.sub;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = CreateIdeaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données de suggestion invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const post = await createIdeaPost(userId, parsed.data);
    return NextResponse.json({ success: true, post });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erreur lors de la création de la suggestion.' },
      { status: 400 },
    );
  }
}
