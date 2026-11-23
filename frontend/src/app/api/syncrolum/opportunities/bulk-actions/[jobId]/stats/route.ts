// GET /api/syncrolum/opportunities/bulk-actions/[jobId]/stats — get job stats and rows, or export CSV
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { jobId } = await params;
    const url = new URL(req.url);
    const resultTypeParam = url.searchParams.get('resultType');
    const isExport = url.searchParams.get('export') === 'csv';

    const job = await prisma.opportunityBulkImportJob.findFirst({
      where: { id: jobId, organizationId: auth.organizationId },
    });

    if (!job) return jsonError('JOB_NOT_FOUND', 404, 'Job introuvable');

    const rows = await prisma.opportunityBulkImportRow.findMany({
      where: {
        jobId,
        ...(resultTypeParam && resultTypeParam !== 'ALL' ? { resultType: resultTypeParam } : {}),
      },
      orderBy: { lineNumber: 'asc' },
    });

    if (isExport) {
      const csvHeaders = "Ligne,Identifiant,Type d'objet,Résultat,Message,Date\n";
      const csvLines = rows
        .map((r) => {
          const cleanIdent = `"${(r.identifier || '').replace(/"/g, '""')}"`;
          const cleanMsg = `"${(r.message || '').replace(/"/g, '""')}"`;
          const dateStr = r.createdAt.toISOString();
          return `${r.lineNumber},${cleanIdent},${r.objectType},${r.resultType},${cleanMsg},${dateStr}`;
        })
        .join('\n');

      return new NextResponse(csvHeaders + csvLines, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="rapport_erreurs_job_${jobId}.csv"`,
        },
      });
    }

    return NextResponse.json({ job, rows });
  });
}
