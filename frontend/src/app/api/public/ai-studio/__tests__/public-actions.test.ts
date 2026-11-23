import { describe, it, expect } from 'vitest';
import { z } from 'zod';

const FormSubmitSchema = z.object({
  email: z.string().email('Format email invalide').optional().or(z.literal('')),
  phone: z.string().optional(),
  name: z.string().max(120).optional(),
  firstName: z.string().max(60).optional(),
  lastName: z.string().max(60).optional(),
  company: z.string().max(100).optional(),
  message: z.string().max(2000).optional(),
  fields: z.record(z.string(), z.unknown()).optional(),
  sourceUrl: z.string().url().optional().or(z.string()),
  referrer: z.string().optional(),
  sponsorCode: z.string().optional(),
});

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

describe('Mission 007 — Public Gateway Actions Schemas', () => {
  it('validates legitimate form submission payload', () => {
    const payload = {
      email: 'lead@entreprise.ci',
      phone: '+22507000000',
      name: 'Amadou Koné',
      company: 'Tech Abidjan',
      message: 'Demande de devis pour un site e-commerce',
      sponsorCode: 'ALPHA_LEADER',
    };

    const parsed = FormSubmitSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid email in form submission', () => {
    const payload = {
      email: 'not-an-email',
      name: 'Test Lead',
    };

    const parsed = FormSubmitSchema.safeParse(payload);
    expect(parsed.success).toBe(false);
  });

  it('validates checkout initiation payload', () => {
    const checkout = {
      productId: 'prod_123456',
      amount: 25000,
      currency: 'XOF',
      customerEmail: 'client@syncrolum.com',
      customerName: 'Fatou Traoré',
      quantity: 1,
    };

    const parsed = CheckoutSchema.safeParse(checkout);
    expect(parsed.success).toBe(true);
  });

  it('rejects checkout with negative or zero amount', () => {
    const checkout = {
      amount: -100,
      customerEmail: 'client@syncrolum.com',
    };

    const parsed = CheckoutSchema.safeParse(checkout);
    expect(parsed.success).toBe(false);
  });
});
