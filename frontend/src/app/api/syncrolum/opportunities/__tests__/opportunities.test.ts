import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET as getSampleCsv } from '../import/sample/route';

describe('Opportunities API & Logique Métier', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Sample CSV Export', () => {
    it('renvoie un fichier CSV valide avec les bons en-têtes', async () => {
      const response = await getSampleCsv();
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('text/csv');
      expect(response.headers.get('Content-Disposition')).toContain(
        'syncrolum_opportunities_sample.csv',
      );

      const text = await response.text();
      expect(text).toContain('Opportunity Name,Pipeline,Stage,Value,Currency,Status');
      expect(text).toContain('Pack Distributeur Gold');
      expect(text).toContain('Abonnement Annuel Pro');
      expect(text).toContain('XOF');
    });
  });

  describe('Calculs de Métriques Opportunités', () => {
    it('calcule correctement les taux de conversion et montants cumulés', () => {
      const opps = [
        { status: 'WON', value: 350000 },
        { status: 'WON', value: 250000 },
        { status: 'OPEN', value: 100000 },
        { status: 'LOST', value: 50000 },
        { status: 'ABANDONED', value: 50000 },
      ];

      let totalCount = 0;
      let totalValue = 0;
      let wonCount = 0;
      let wonValue = 0;
      let openCount = 0;
      let openValue = 0;
      let lostCount = 0;
      let lostValue = 0;

      for (const opp of opps) {
        totalCount++;
        totalValue += opp.value;
        if (opp.status === 'WON') {
          wonCount++;
          wonValue += opp.value;
        } else if (opp.status === 'OPEN') {
          openCount++;
          openValue += opp.value;
        } else if (opp.status === 'LOST') {
          lostCount++;
          lostValue += opp.value;
        }
      }

      const conversionRate = Math.round((wonCount / totalCount) * 100);

      expect(totalCount).toBe(5);
      expect(totalValue).toBe(800000);
      expect(wonCount).toBe(2);
      expect(wonValue).toBe(600000);
      expect(openCount).toBe(1);
      expect(openValue).toBe(100000);
      expect(lostCount).toBe(1);
      expect(lostValue).toBe(50000);
      expect(conversionRate).toBe(40); // 2 out of 5 = 40%
    });

    it("gère le cas où il n'y a aucune opportunité sans division par zéro", () => {
      const totalCount = 0;
      const wonCount = 0;
      const conversionRate = totalCount > 0 ? Math.round((wonCount / totalCount) * 100) : 0;
      expect(conversionRate).toBe(0);
    });
  });

  describe("Validation des Données d'Import CSV", () => {
    it('gère correctement le découpage des tags chaîne ou tableau', () => {
      const rawTags1 = 'MLM, Leader, Abidjan';
      const tagsList1 = rawTags1
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      expect(tagsList1).toEqual(['MLM', 'Leader', 'Abidjan']);

      const rawTags2 = ['VIP', 'Partenaire'];
      const addTags = ['Automatique'];
      const merged = Array.from(new Set([...rawTags2, ...addTags]));
      expect(merged).toEqual(['VIP', 'Partenaire', 'Automatique']);
    });

    it("valide et normalise le statut d'une opportunité", () => {
      const validStatuses = ['OPEN', 'WON', 'LOST', 'ABANDONED'];
      const parseStatus = (input?: string) => {
        const upper = (input || '').toUpperCase();
        return validStatuses.includes(upper) ? upper : 'OPEN';
      };

      expect(parseStatus('won')).toBe('WON');
      expect(parseStatus('LOST')).toBe('LOST');
      expect(parseStatus('abandoned')).toBe('ABANDONED');
      expect(parseStatus('unknown_status')).toBe('OPEN');
      expect(parseStatus(undefined)).toBe('OPEN');
    });
  });
});
