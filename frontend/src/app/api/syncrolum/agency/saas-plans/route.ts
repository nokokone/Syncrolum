export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { requireAgencyCapability } from '@/lib/server/middleware/require-capability';
import { listSaasPlans, createSaasPlan } from '@/lib/server/agency/service';

const CreatePlanSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().optional(),
  category: z.string().optional(),
  monthlyPriceCents: z.number().int().nonnegative(),
  annualPriceCents: z.number().int().nonnegative(),
  currency: z.string().default('XOF'),
  userLimit: z.number().int().positive().optional(),
  contactLimit: z.number().int().positive().optional(),
  features: z.any().default({}),
  snapshotId: z.string().optional(),
  trialDays: z.number().int().nonnegative().default(14),
  complimentaryCreditsCents: z.number().int().nonnegative().default(0),
  creditMode: z.enum(['ONE_TIME', 'RECURRING']).default('ONE_TIME'),
  rolloverCredits: z.boolean().default(false),
  rebillingMarkups: z.any().optional(),
  isDefault: z.boolean().default(false),
});

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  try {
    const plans = await listSaasPlans(auth.agencyId);
    return NextResponse.json({ plans });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'LIST_PLANS_ERROR' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const parsed = CreatePlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'INVALID_DATA', details: parsed.error.format() },
        { status: 400 },
      );
    }

    // Offres SaaS revendues aux sous-comptes : refacturation, Scale / SaaS Pro.
    const gate = await requireAgencyCapability(auth.agencyId, 'CAN_REBILL_SUBACCOUNTS');
    if (gate instanceof NextResponse) return gate;

    const plan = await createSaasPlan(auth.agencyId, parsed.data);
    return NextResponse.json({ success: true, plan }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CREATE_PLAN_ERROR' }, { status: 400 });
  }
}
