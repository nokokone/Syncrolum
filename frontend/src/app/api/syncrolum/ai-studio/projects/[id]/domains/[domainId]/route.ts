export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ id: string; domainId: string }> },
) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    try {
      const auth = await requireUserAndOrg(req, { needCsrf: true });
      if (auth instanceof NextResponse) {
        return auth;
      }

      const { id: projectId, domainId } = await props.params;

      const domain = await prisma.aIStudioDomain.findFirst({
        where: { id: domainId, projectId, organizationId: auth.organizationId },
      });

      if (!domain) {
        return jsonError('Domaine introuvable', 404);
      }

      await prisma.aIStudioDomain.delete({
        where: { id: domain.id },
      });

      return NextResponse.json({
        success: true,
        message: 'Domaine détaché avec succès.',
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la suppression du domaine',
        500,
      );
    }
  });
}
