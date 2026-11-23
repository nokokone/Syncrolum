export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const CsvItemSchema = z.object({
  title: z.string().min(1),
  amount: z.coerce.number().min(0),
  currency: z.string().default('XOF'),
  productType: z.enum(['PHYSICAL', 'DIGITAL']).default('PHYSICAL'),
  sku: z.string().optional(),
  availableQty: z.coerce.number().optional().default(0),
});

const ImportCsvSchema = z.object({
  items: z.array(CsvItemSchema).min(1, 'Au moins un produit est requis pour l import'),
});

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

    const parsed = ImportCsvSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Format d import CSV invalide');
    }

    let createdCount = 0;
    for (const item of parsed.data.items) {
      await prisma.catalogProduct.create({
        data: {
          organizationId: auth.organizationId,
          title: item.title,
          productType: item.productType,
          sku: item.sku || null,
          trackInventory: (item.availableQty || 0) > 0,
          availableQty: item.availableQty || 0,
          prices: {
            create: {
              name: 'Prix Standard',
              pricingType: 'ONETIME',
              amount: item.amount,
              currency: item.currency,
            },
          },
        },
      });
      createdCount++;
    }

    return NextResponse.json({
      success: true,
      message: `${createdCount} produit(s) importé(s) avec succès`,
      count: createdCount,
    });
  });
}
