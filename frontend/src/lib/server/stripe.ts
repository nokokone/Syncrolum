import 'server-only';
import { createPortalSession, createCheckoutSession } from '@/lib/syncrolum/billing/stripe-client';

/**
 * Lightweight Stripe facade providing native compatibility with the official
 * Stripe SDK method signatures (billingPortal.sessions.create, checkout.sessions.create)
 * without pulling in heavy CJS dependencies into the serverless bundle.
 */
export const stripe = {
  billingPortal: {
    sessions: {
      create: async (params: { customer: string; return_url: string }) => {
        const res = await createPortalSession({
          customerId: params.customer,
          returnUrl: params.return_url,
        });
        if (!res.ok) {
          throw new Error(res.error);
        }
        return { url: res.url };
      },
    },
  },
  checkout: {
    sessions: {
      create: async (params: {
        mode?: string;
        payment_method_types?: string[];
        line_items?: Array<{ price: string; quantity: number }>;
        customer?: string;
        client_reference_id?: string;
        customer_email?: string;
        success_url: string;
        cancel_url: string;
        trial_period_days?: number;
      }) => {
        const priceId = params.line_items?.[0]?.price;
        if (!priceId) throw new Error('Missing price in line_items');
        if (!params.client_reference_id) throw new Error('Missing client_reference_id');

        const res = await createCheckoutSession({
          priceId,
          organizationId: params.client_reference_id,
          customerId: params.customer ?? null,
          customerEmail: params.customer_email ?? null,
          successUrl: params.success_url,
          cancelUrl: params.cancel_url,
          ...(params.trial_period_days !== undefined
            ? { trialDays: params.trial_period_days }
            : {}),
        });
        if (!res.ok) {
          throw new Error(res.error);
        }
        return { id: res.id, url: res.url };
      },
    },
  },
};
