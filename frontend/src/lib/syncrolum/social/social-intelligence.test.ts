import { describe, it, expect } from 'vitest';
import { evaluateAlertThresholds } from './alert-dispatcher';

describe('Social Intelligence Alert Thresholds Logic', () => {
  describe('MAJOR_SPIKES (seuil ±50%)', () => {
    it('déclenche si la variation est >= +50%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'MAJOR_SPIKES',
        previousMentions: 100,
        lastMentions: 155,
      });
      expect(res.shouldTrigger).toBe(true);
      expect(res.deltaMentionsPercent).toBe(55);
      expect(res.thresholdPercent).toBe(50);
    });

    it('déclenche si la baisse est >= 50% (baisse critique)', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'MAJOR_SPIKES',
        previousMentions: 100,
        lastMentions: 48,
      });
      expect(res.shouldTrigger).toBe(true);
      expect(res.deltaMentionsPercent).toBe(-52);
    });

    it('ne déclenche PAS si la variation est sous 50%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'MAJOR_SPIKES',
        previousMentions: 100,
        lastMentions: 142,
      });
      expect(res.shouldTrigger).toBe(false);
      expect(res.deltaMentionsPercent).toBe(42);
    });
  });

  describe('BALANCED (seuil ±25% Recommandé)', () => {
    it('déclenche si la variation est >= +25%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'BALANCED',
        previousMentions: 210,
        lastMentions: 269,
      });
      expect(res.shouldTrigger).toBe(true);
      expect(res.deltaMentionsPercent).toBe(28);
      expect(res.thresholdPercent).toBe(25);
    });

    it('déclenche si les mentions négatives explosent de +30%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'BALANCED',
        previousMentions: 100,
        lastMentions: 110, // mentions globales stables
        previousNegativeMentions: 50,
        negativeMentions: 68, // +36% négatives
      });
      expect(res.shouldTrigger).toBe(true);
      expect(res.deltaNegativePercent).toBe(36);
    });

    it('ne déclenche PAS si la variation est sous 25%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'BALANCED',
        previousMentions: 200,
        lastMentions: 230, // +15%
      });
      expect(res.shouldTrigger).toBe(false);
      expect(res.deltaMentionsPercent).toBe(15);
    });
  });

  describe('CATCH_ALL (seuil ±10%)', () => {
    it('déclenche dès qu’un mouvement dépasse ±10%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'CATCH_ALL',
        previousMentions: 100,
        lastMentions: 112,
      });
      expect(res.shouldTrigger).toBe(true);
      expect(res.deltaMentionsPercent).toBe(12);
      expect(res.thresholdPercent).toBe(10);
    });

    it('ne déclenche PAS pour des bruits minimes sous 10%', () => {
      const res = evaluateAlertThresholds({
        sensitivity: 'CATCH_ALL',
        previousMentions: 100,
        lastMentions: 104,
      });
      expect(res.shouldTrigger).toBe(false);
      expect(res.deltaMentionsPercent).toBe(4);
    });
  });
});
