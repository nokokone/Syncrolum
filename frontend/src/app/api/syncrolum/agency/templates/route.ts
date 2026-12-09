export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import {
  getTemplateLibraryItems,
  createTemplateLibraryItem,
} from '@/lib/server/marketplace/service';

const CreateTemplateSchema = z.object({
  assetType: z.enum(['FUNNEL', 'WEBSITE', 'EMAIL', 'SOCIAL_PLANNER', 'FORM', 'SURVEY']),
  title: z.string().trim().min(2),
  category: z.string().trim().min(2),
  subType: z.string().trim().optional().nullable(),
  thumbnailUrl: z.string().trim().url().optional().nullable(),
  status: z.enum(['PUBLISHED', 'DRAFT']).optional(),
  payload: z.any().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const url = new URL(req.url);
  const assetType = url.searchParams.get('assetType') || undefined;
  const scope = (url.searchParams.get('scope') as 'ALL' | 'MINE') || 'ALL';
  const category = url.searchParams.get('category') || undefined;
  const search = url.searchParams.get('search') || undefined;

  try {
    const data = await getTemplateLibraryItems({
      assetType,
      scope,
      category,
      search,
      agencyId: auth.agencyId,
    });
    return NextResponse.json(data);
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la récupération des modèles.',
      },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide' }, { status: 400 });
  }

  const parsed = CreateTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données de modèle invalides', details: parsed.error.format() },
      { status: 400 },
    );
  }

  try {
    const template = await createTemplateLibraryItem(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, template });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la création du modèle.',
      },
      { status: 400 },
    );
  }
}
