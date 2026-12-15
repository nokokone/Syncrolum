export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { updateSaasPlan, deleteSaasPlan } from '@/lib/server/agency/service';

// Liste blanche des champs modifiables : agencyId, saleLinkSlug, relations… sont refusés.
const UpdatePlanSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    monthlyPriceCents: z.number().int().nonnegative().optional(),
    annualPriceCents: z.number().int().nonnegative().optional(),
    currency: z.string().optional(),
    userLimit: z.number().int().positive().optional(),
    contactLimit: z.number().int().positive().optional(),
    features: z.any().optional(),
    snapshotId: z.string().nullable().optional(),
    trialDays: z.number().int().nonnegative().optional(),
    complimentaryCreditsCents: z.number().int().nonnegative().optional(),
    creditMode: z.enum(['ONE_TIME', 'RECURRING']).optional(),
    rolloverCredits: z.boolean().optional(),
    rebillingMarkups: z.any().optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const parsed = UpdatePlanSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }
    const plan = await updateSaasPlan(auth.agencyId, id, parsed.data);
    return NextResponse.json({ success: true, plan });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    await deleteSaasPlan(auth.agencyId, id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
