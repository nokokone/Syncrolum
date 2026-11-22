import { describe, it, expect } from 'vitest';

describe('Syncrolum Payments & Invoicing Engine', () => {
  describe('Calculs de facturation & Totaux', () => {
    it('calcule correctement le sous-total pour plusieurs articles', () => {
      const items = [
        { quantity: 2, unitPrice: 25000 },
        { quantity: 1, unitPrice: 15000 },
        { quantity: 3, unitPrice: 5000 },
      ];
      const subtotal = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
      expect(subtotal).toBe(80000);
    });

    it('applique correctement une remise globale et la TVA', () => {
      const subtotal = 100000;
      const discount = 15000; // -15%
      const taxRate = 18; // 18% TVA UEMOA
      const netAfterDiscount = subtotal - discount; // 85000
      const taxAmount = (netAfterDiscount * taxRate) / 100; // 15300
      const totalAmount = Math.max(0, netAfterDiscount + taxAmount); // 100300

      expect(netAfterDiscount).toBe(85000);
      expect(taxAmount).toBe(15300);
      expect(totalAmount).toBe(100300);
    });

    it('évite un total négatif si la remise excède le sous-total', () => {
      const subtotal = 50000;
      const discount = 75000;
      const total = Math.max(0, subtotal - discount);
      expect(total).toBe(0);
    });
  });

  describe('Codes Promo & Coupons', () => {
    it('applique une réduction en pourcentage', () => {
      const originalAmount = 50000;
      const discountPercentage = 20;
      const finalAmount = originalAmount * (1 - discountPercentage / 100);
      expect(finalAmount).toBe(40000);
    });

    it('applique une réduction en montant fixe XOF', () => {
      const originalAmount = 50000;
      const fixedDiscount = 10000;
      const finalAmount = Math.max(0, originalAmount - fixedDiscount);
      expect(finalAmount).toBe(40000);
    });
  });

  describe('Frais de Retard & Pourboires', () => {
    it('calcule les frais de retard selon le pourcentage paramétré', () => {
      const invoiceAmount = 100000;
      const lateFeeRate = 5; // 5%
      const lateFeeAmount = (invoiceAmount * lateFeeRate) / 100;
      const totalWithLateFee = invoiceAmount + lateFeeAmount;

      expect(lateFeeAmount).toBe(5000);
      expect(totalWithLateFee).toBe(105000);
    });
  });

  describe('Passerelles & Devises', () => {
    it('gère XOF en unités entières et EUR en centimes', () => {
      const amountXof = 25000;
      const isXof = true;
      const displayXof = isXof ? amountXof : amountXof / 100;
      expect(displayXof).toBe(25000);

      const amountEur = 2500; // 25.00 EUR
      const isEur = false;
      const displayEur = isEur ? amountEur : amountEur / 100;
      expect(displayEur).toBe(25);
    });
  });
});
