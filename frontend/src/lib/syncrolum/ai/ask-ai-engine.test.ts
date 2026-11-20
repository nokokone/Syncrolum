import { describe, it, expect } from 'vitest';
import { extractPaymentIntent } from './ask-ai-engine';

describe('Ask AI Engine — extractPaymentIntent', () => {
  it('detects a mobile money payment prompt with amount and recipient', () => {
    const prompt = 'Crée un lien Mobile Money de 25 000 XOF pour Kouassi';
    const result = extractPaymentIntent(prompt);

    expect(result.isPayment).toBe(true);
    expect(result.amountXof).toBe(25000);
    expect(result.recipientName).toBe('Kouassi');
  });

  it('detects amount formatted without spaces and FCFA currency', () => {
    const prompt = 'Génère une facture de 50000 FCFA pour Jean-Marc';
    const result = extractPaymentIntent(prompt);

    expect(result.isPayment).toBe(true);
    expect(result.amountXof).toBe(50000);
    expect(result.recipientName).toBe('Jean-Marc');
  });

  it('returns isPayment=false for normal chat queries without payment intent', () => {
    const prompt = 'Comment faire pour relancer mes prospects sur WhatsApp ?';
    const result = extractPaymentIntent(prompt);

    expect(result.isPayment).toBe(false);
    expect(result.amountXof).toBeUndefined();
  });
});
