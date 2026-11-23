import { describe, it, expect, vi, beforeEach } from 'vitest';
import { assessCampaignRisk } from './risk-assessor';

const mockDomainFindFirst = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailDomain: {
      findFirst: (...args: unknown[]) => mockDomainFindFirst(...args),
    },
  },
}));

describe('Campaign Risk Assessor (Anti-Spam & Deliverability Guard)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('flags high risk when unsubscribe link is missing and spam triggers are detected', async () => {
    mockDomainFindFirst.mockResolvedValue(null);

    const result = await assessCampaignRisk({
      organizationId: 'org-test',
      fromEmail: 'contact@unknown-domain.com',
      subject: 'GAGNEZ DE L ARGENT RAPIDEMENT SANS EFFORT 100% GRATUIT',
      htmlContent:
        '<h1>Rejoignez notre réseau et gagnez de l argent sans effort</h1><p>Cliquez ici pour encaisser vos gains.</p>',
    });

    expect(result.score).toBe('HIGH');
    expect(result.spamScorePoints).toBeGreaterThan(60);
    expect(result.alerts.some((a) => a.includes('Lien de désabonnement manquant'))).toBe(true);
    expect(result.alerts.some((a) => a.includes('SPF/DKIM'))).toBe(true);
  });

  it('gives LOW risk score to verified domain with clean copy and unsubscribe link', async () => {
    mockDomainFindFirst.mockResolvedValue({
      id: 'dom-1',
      domain: 'syncrolum.com',
      status: 'VERIFIED',
      spfVerified: true,
      dkimVerified: true,
      dmarcVerified: true,
    });

    const result = await assessCampaignRisk({
      organizationId: 'org-test',
      fromEmail: 'newsletter@syncrolum.com',
      subject: 'Votre récapitulatif hebdomadaire d’activité',
      htmlContent:
        '<p>Bonjour, voici votre point hebdomadaire sur vos filleuls.</p><p><a href="{{unsubscribe_link}}">Se désabonner</a></p>',
    });

    expect(result.score).toBe('LOW');
    expect(result.spamScorePoints).toBeLessThanOrEqual(20);
    expect(result.alerts.length).toBe(0);
  });
});
