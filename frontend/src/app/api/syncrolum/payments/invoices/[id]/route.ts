export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateInvoiceSchema = z.object({
  title: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'SENT', 'DUE', 'PAID', 'OVERDUE', 'CANCELLED']).optional(),
  dueDate: z.string().datetime().or(z.string().min(1)).optional(),
  currency: z.string().length(3).optional(),
  items: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().min(1),
        description: z.string().optional(),
        quantity: z.number().min(1).default(1),
        unitPrice: z.number().min(0).default(0),
        taxRate: z.number().min(0).optional().default(0),
        productId: z.string().optional(),
      }),
    )
    .optional(),
  discountAmount: z.number().min(0).optional(),
  taxAmount: z.number().min(0).optional(),
  lateFees: z
    .object({
      enabled: z.boolean(),
      ratePercentage: z.number(),
      fixedAmount: z.number(),
      graceDays: z.number(),
    })
    .optional(),
  tipping: z
    .object({
      enabled: z.boolean(),
      suggestions: z.array(z.number()),
    })
    .optional(),
  termsHtml: z.string().optional().nullable(),
  opportunityId: z.string().optional().nullable(),
});

export async function GET(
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
      include: {
        contact: true,
        opportunity: true,
        transactions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!invoice) {
      return jsonError('invoice_not_found', 404, 'Facture introuvable');
    }

    return NextResponse.json({
      success: true,
      data: invoice,
      publicUrl: `/pay/${invoice.publicToken}`,
    });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.invoice.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('invoice_not_found', 404, 'Facture introuvable');
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = UpdateInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de mise à jour invalides');
    }

    const data = parsed.data;
    const updatePayload: Prisma.InvoiceUpdateInput = {};

    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.status !== undefined) updatePayload.status = data.status;
    if (data.dueDate !== undefined) updatePayload.dueDate = new Date(data.dueDate);
    if (data.currency !== undefined) updatePayload.currency = data.currency;
    if (data.termsHtml !== undefined) updatePayload.termsHtml = data.termsHtml;
    if (data.opportunityId !== undefined) {
      updatePayload.opportunity = data.opportunityId
        ? { connect: { id: data.opportunityId } }
        : { disconnect: true };
    }
    if (data.lateFees !== undefined) {
      updatePayload.lateFeesJson = data.lateFees as unknown as Prisma.InputJsonValue;
    }
    if (data.tipping !== undefined) {
      updatePayload.tippingJson = data.tipping as unknown as Prisma.InputJsonValue;
    }

    if (
      data.items !== undefined ||
      data.discountAmount !== undefined ||
      data.taxAmount !== undefined
    ) {
      const items =
        (data.items ?? (existing.itemsJson as Array<{ quantity: number; unitPrice: number }>)) ||
        [];
      const discount = data.discountAmount ?? existing.discountAmount;
      const tax = data.taxAmount ?? existing.taxAmount;

      const subtotal = items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
      const totalAmount = Math.max(0, subtotal - discount + tax);

      if (data.items !== undefined) {
        updatePayload.itemsJson = data.items as unknown as Prisma.InputJsonValue;
      }
      updatePayload.subtotal = subtotal;
      updatePayload.discountAmount = discount;
      updatePayload.taxAmount = tax;
      updatePayload.totalAmount = totalAmount;
    }

    const updated = await prisma.invoice.update({
      where: { id },
      data: updatePayload,
      include: {
        contact: true,
        opportunity: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.invoice.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('invoice_not_found', 404, 'Facture introuvable');
    }

    await prisma.invoice.delete({ where: { id } });

    return NextResponse.json({ success: true, deletedId: id });
  });
}
