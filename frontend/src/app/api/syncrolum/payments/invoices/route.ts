export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const InvoiceItemSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  description: z.string().optional(),
  quantity: z.number().min(1).default(1),
  unitPrice: z.number().min(0).default(0),
  taxRate: z.number().min(0).max(100).optional().default(0),
  productId: z.string().optional(),
});

const CreateInvoiceSchema = z.object({
  contactId: z.string().min(1, 'Un contact client est requis'),
  opportunityId: z.string().optional().nullable(),
  type: z.enum(['INVOICE', 'ESTIMATE', 'RECURRING_TEMPLATE']).default('INVOICE'),
  title: z.string().optional().nullable(),
  dueDate: z.string().datetime().or(z.string().min(1)),
  currency: z.string().length(3).default('XOF'),
  items: z.array(InvoiceItemSchema).min(1, 'Au moins un article est requis'),
  discountAmount: z.number().min(0).default(0),
  taxAmount: z.number().min(0).default(0),
  lateFees: z
    .object({
      enabled: z.boolean().default(false),
      ratePercentage: z.number().min(0).default(0),
      fixedAmount: z.number().min(0).default(0),
      graceDays: z.number().min(0).default(0),
    })
    .optional(),
  tipping: z
    .object({
      enabled: z.boolean().default(false),
      suggestions: z.array(z.number()).default([5, 10, 15]),
    })
    .optional(),
  termsHtml: z.string().optional().nullable(),
  attachments: z
    .array(
      z.object({
        name: z.string(),
        url: z.string(),
        size: z.number().optional(),
      }),
    )
    .optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const typeParam = url.searchParams.get('type') || 'ALL';
    const statusParam = url.searchParams.get('status') || 'ALL';
    const searchParam = url.searchParams.get('search')?.trim();
    const contactIdParam = url.searchParams.get('contactId');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '25', 10)));
    const skip = (page - 1) * limit;

    const where: Prisma.InvoiceWhereInput = {
      organizationId: auth.organizationId,
    };

    if (typeParam !== 'ALL') {
      where.type = typeParam;
    }
    if (statusParam !== 'ALL') {
      where.status = statusParam;
    }
    if (contactIdParam) {
      where.contactId = contactIdParam;
    }
    if (searchParam) {
      where.OR = [
        { invoiceNumber: { contains: searchParam, mode: 'insensitive' } },
        { title: { contains: searchParam, mode: 'insensitive' } },
        {
          contact: {
            OR: [
              { firstName: { contains: searchParam, mode: 'insensitive' } },
              { lastName: { contains: searchParam, mode: 'insensitive' } },
              { email: { contains: searchParam, mode: 'insensitive' } },
              { company: { contains: searchParam, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const [invoices, totalCount, allInvoices] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          contact: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              company: true,
            },
          },
          opportunity: {
            select: {
              id: true,
              name: true,
              value: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where: { organizationId: auth.organizationId },
        select: { status: true, totalAmount: true, dueDate: true },
      }),
    ]);

    // KPI calculation
    const now = new Date();
    const kpi = {
      draft: { count: 0, amount: 0 },
      due: { count: 0, amount: 0 },
      received: { count: 0, amount: 0 },
      overdue: { count: 0, amount: 0 },
    };

    for (const inv of allInvoices) {
      if (inv.status === 'DRAFT') {
        kpi.draft.count += 1;
        kpi.draft.amount += inv.totalAmount;
      } else if (inv.status === 'PAID') {
        kpi.received.count += 1;
        kpi.received.amount += inv.totalAmount;
      } else if (inv.status === 'OVERDUE' || (inv.dueDate && new Date(inv.dueDate) < now)) {
        kpi.overdue.count += 1;
        kpi.overdue.amount += inv.totalAmount;
      } else {
        kpi.due.count += 1;
        kpi.due.amount += inv.totalAmount;
      }
    }

    return NextResponse.json({
      success: true,
      data: invoices,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
      kpi,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = CreateInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de facture invalides');
    }

    const data = parsed.data;

    const contact = await prisma.contact.findFirst({
      where: { id: data.contactId, organizationId: auth.organizationId },
    });
    if (!contact) {
      return jsonError(
        'contact_not_found',
        404,
        'Contact client introuvable dans cette organisation',
      );
    }

    const countThisYear = await prisma.invoice.count({
      where: {
        organizationId: auth.organizationId,
        type: data.type,
      },
    });

    const prefix =
      data.type === 'ESTIMATE' ? 'DEV' : data.type === 'RECURRING_TEMPLATE' ? 'REC' : 'FAC';
    const year = new Date().getFullYear();
    const invoiceNumber = `${prefix}-${year}-${String(countThisYear + 1).padStart(4, '0')}`;

    const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const totalAmount = Math.max(0, subtotal - data.discountAmount + data.taxAmount);

    const publicToken = randomUUID().replace(/-/g, '').slice(0, 24);

    const invoice = await prisma.invoice.create({
      data: {
        organizationId: auth.organizationId,
        contactId: data.contactId,
        opportunityId: data.opportunityId || null,
        type: data.type,
        invoiceNumber,
        title:
          data.title ||
          (data.type === 'ESTIMATE' ? `Devis ${invoiceNumber}` : `Facture ${invoiceNumber}`),
        status: 'DRAFT',
        dueDate: new Date(data.dueDate),
        currency: data.currency,
        itemsJson: data.items as unknown as Prisma.InputJsonValue,
        subtotal,
        discountAmount: data.discountAmount,
        taxAmount: data.taxAmount,
        totalAmount,
        lateFeesJson: (data.lateFees ?? {}) as unknown as Prisma.InputJsonValue,
        tippingJson: (data.tipping ?? {}) as unknown as Prisma.InputJsonValue,
        termsHtml: data.termsHtml || null,
        attachmentsJson: (data.attachments ?? []) as unknown as Prisma.InputJsonValue,
        publicToken,
      },
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            company: true,
          },
        },
        opportunity: {
          select: {
            id: true,
            name: true,
            value: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: invoice,
        publicUrl: `/pay/${invoice.publicToken}`,
      },
      { status: 201 },
    );
  });
}
