export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import {
  executePaymentCheckout,
  type PaymentsIntegrationConfig,
} from '@/lib/ai-studio/integrations';

const CheckoutSchema = z.object({
  productId: z.string().optional(),
  amount: z.number().positive().optional(),
  currency: z.string().length(3).optional(),
  customerEmail: z.string().email('Format email invalide'),
  customerName: z.string().max(120).optional(),
  customerPhone: z.string().optional(),
  quantity: z.number().int().positive().default(1),
  successUrl: z.string().optional(),
  cancelUrl: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug: projectId } = await params;

  // Look up project
  const project = await prisma.aIStudioProject.findFirst({
    where: {
      OR: [{ id: projectId }, { slug: projectId }],
    },
    select: {
      id: true,
      slug: true,
      organizationId: true,
      status: true,
    },
  });

  if (!project || project.status === 'ARCHIVED') {
    return NextResponse.json(
      { ok: false, error: 'Projet introuvable ou non disponible.' },
      { status: 404 },
    );
  }

  // Verify that SYNCROLUM_PAYMENTS is active for this project
  const paymentsIntegration = await prisma.aIStudioIntegration.findFirst({
    where: {
      projectId: project.id,
      provider: 'SYNCROLUM_PAYMENTS',
      enabled: true,
    },
  });

  if (!paymentsIntegration) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Le module de paiement n’est pas activé pour ce projet. Veuillez contacter l’administrateur du site.',
      },
      { status: 400 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = CheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Données invalides' },
      { status: 400 },
    );
  }

  const checkoutData = parsed.data;

  try {
    const result = await executePaymentCheckout({
      organizationId: project.organizationId,
      projectId: project.id,
      projectSlug: project.slug,
      data: checkoutData,
      config: (paymentsIntegration.configJson || {}) as PaymentsIntegrationConfig,
    });

    return NextResponse.json({
      ok: true,
      orderId: result.orderId,
      checkoutUrl: result.checkoutUrl,
      amount: result.amount,
      currency: result.currency,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur lors de l’initialisation du paiement.';
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 },
    );
  }
}
