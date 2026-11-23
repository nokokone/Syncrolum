// DELETE /api/syncrolum/ai-studio/templates/[templateId]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { deleteCustomTemplate } from '@/lib/ai-studio/templates/template-manager';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ templateId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { templateId } = await params;
    if (!templateId) {
      return jsonError('Identifiant de modèle requis', 400);
    }

    try {
      const res = await deleteCustomTemplate({
        templateId,
        organizationId: auth.organizationId,
      });
      return NextResponse.json(res);
    } catch (err: any) {
      return jsonError(err?.message || 'Impossible de supprimer ce modèle.', 403);
    }
  });
}
