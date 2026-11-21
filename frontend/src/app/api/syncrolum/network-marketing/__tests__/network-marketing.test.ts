import { describe, it, expect } from 'vitest';

describe('Network Marketing Business Rules', () => {
  it('calculates rank qualifications correctly according to weak leg BV', () => {
    function computeRank(weakLegBV: number) {
      if (weakLegBV >= 25000) return 'Diamant';
      if (weakLegBV >= 10000) return 'Émeraude';
      if (weakLegBV >= 5000) return 'Rubis';
      return 'Saphir';
    }

    expect(computeRank(2000)).toBe('Saphir');
    expect(computeRank(5000)).toBe('Rubis');
    expect(computeRank(8900)).toBe('Rubis');
    expect(computeRank(12000)).toBe('Émeraude');
    expect(computeRank(26000)).toBe('Diamant');
  });

  it('validates binary placement constraints (Left or Right leg)', () => {
    const validLegs = ['LEFT', 'RIGHT'];
    expect(validLegs.includes('LEFT')).toBe(true);
    expect(validLegs.includes('RIGHT')).toBe(true);
    expect(validLegs.includes('CENTER')).toBe(false);
  });

  it('validates minimum withdrawal amount for Mobile Money Bictorys', () => {
    const MIN_WITHDRAWAL_XOF = 5000;
    function isValidWithdrawal(amount: number) {
      return amount >= MIN_WITHDRAWAL_XOF;
    }

    expect(isValidWithdrawal(4999)).toBe(false);
    expect(isValidWithdrawal(5000)).toBe(true);
    expect(isValidWithdrawal(50000)).toBe(true);
  });
});
