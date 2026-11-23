export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    // Fetch transactions that are succeeded or orders
    const [transactions, legacyOrders] = await Promise.all([
      prisma.paymentTransaction.findMany({
        where: { organizationId: auth.organizationId },
        include: {
          contact: {
            select: { id: true, firstName: true, lastName: true, email: true, phone: true },
          },
          invoice: {
            select: { id: true, invoiceNumber: true, title: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.order.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    // Map combined list
    const mappedTx = transactions.map((t) => ({
      id: t.id,
      orderNumber: t.invoice?.invoiceNumber || `CMD-${t.id.slice(-6).toUpperCase()}`,
      customerName: t.contact
        ? `${t.contact.firstName || ''} ${t.contact.lastName || ''}`.trim()
        : t.customerEmail || 'Client',
      customerEmail: t.customerEmail || t.contact?.email || null,
      customerPhone: t.customerPhone || t.contact?.phone || null,
      amount: t.amount,
      currency: t.currency,
      paymentMethod: t.method || t.provider,
      status: t.status === 'SUCCEEDED' ? 'PAID' : t.status,
      createdAt: t.createdAt.toISOString(),
      type: 'TRANSACTION',
    }));

    const mappedLegacy = legacyOrders.map((o) => ({
      id: o.id,
      orderNumber: `LEG-${o.id.slice(-6).toUpperCase()}`,
      customerName: o.customerName || 'Client',
      customerEmail: o.customerEmail || null,
      customerPhone: o.customerPhone || null,
      amount: o.amount,
      currency: o.currency,
      paymentMethod: o.paymentMethod || 'MANUAL',
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      type: 'LEGACY_ORDER',
    }));

    const combined = [...mappedTx, ...mappedLegacy].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return NextResponse.json({
      success: true,
      data: combined,
      total: combined.length,
    });
  });
}
