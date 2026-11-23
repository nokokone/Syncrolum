// GET, POST /api/syncrolum/ai-studio/templates
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import {
  listTemplates,
  instantiateTemplate,
  saveProjectAsTemplate,
} from '@/lib/ai-studio/templates/template-manager';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search')?.toLowerCase() || '';
    const scopeParam = searchParams.get('scope');
    const scope = scopeParam === 'OFFICIAL' || scopeParam === 'TEAM' ? scopeParam : 'ALL';

    const result = await listTemplates({
      organizationId: auth.organizationId,
      category,
      search,
      scope,
    });

    return NextResponse.json(result);
  });
}

const SaveFromProjectSchema = z.object({
  action: z.literal('save-from-project'),
  projectId: z.string().min(1),
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  category: z.string().default('BUSINESS'),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonError('Corps de requête invalide.', 400);
    }

    // 1. Sauvegarde d'un projet en tant que modèle d'équipe
    if (body.action === 'save-from-project') {
      const parsed = SaveFromProjectSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError('Données de création de modèle invalides.', 400);
      }
      try {
        const res = await saveProjectAsTemplate({
          projectId: parsed.data.projectId,
          organizationId: auth.organizationId,
          userId: auth.userId,
          title: parsed.data.title,
          description: parsed.data.description,
          category: parsed.data.category,
        });
        return NextResponse.json(res);
      } catch (err: any) {
        return jsonError(err?.message || 'Erreur lors de la sauvegarde du modèle.', 400);
      }
    }

    // 2. Instanciation d'un modèle (support action='instantiate' ou direct templateId)
    const templateId = body.templateId;
    const projectName = body.projectName;

    if (!templateId || typeof templateId !== 'string') {
      return jsonError('Veuillez sélectionner un modèle valide.', 400);
    }

    try {
      const res = await instantiateTemplate({
        templateId,
        organizationId: auth.organizationId,
        userId: auth.userId,
        projectName,
      });
      return NextResponse.json(res);
    } catch (err: any) {
      return jsonError(err?.message || 'Erreur lors de l’instanciation du modèle.', 400);
    }
  });
}
