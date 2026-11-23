export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const invoice = await prisma.invoice.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { contact: true },
    });

    if (!invoice) {
      return jsonError('invoice_not_found', 404, 'Facture introuvable');
    }

    const newStatus = invoice.status === 'DRAFT' ? 'SENT' : invoice.status;

    const updated = await prisma.invoice.update({
      where: { id },
      data: { status: newStatus },
      include: { contact: true },
    });

    const publicUrl = `/pay/${invoice.publicToken}`;

    return NextResponse.json({
      success: true,
      message: `Facture ${invoice.invoiceNumber} transmise au client ${invoice.contact.firstName || ''} ${invoice.contact.lastName || ''}`,
      publicUrl,
      data: updated,
    });
  });
}
