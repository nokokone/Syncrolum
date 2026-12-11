import { describe, it, expect } from 'vitest';
import {
  validateHostname,
  generateVerificationToken,
  generateDomainVerificationInstructions,
  mapDomainToDTO,
} from '../domain-verifier';

describe('AI Studio Deployment Engine — Domain Verifier', () => {
  describe('validateHostname', () => {
    it('valide des noms de domaine et sous-domaines légitimes', () => {
      expect(validateHostname('mon-site.com').valid).toBe(true);
      expect(validateHostname('app.startup.io').valid).toBe(true);
      expect(validateHostname('boutique.paris.fr').valid).toBe(true);
      expect(validateHostname('https://espace-client.ci/').normalizedHostname).toBe(
        'espace-client.ci',
      );
    });

    it('rejette les domaines réservés par Syncrolum', () => {
      const res1 = validateHostname('syncrolum.com');
      expect(res1.valid).toBe(false);
      expect(res1.error).toContain('réservé ou restreint');

      const res2 = validateHostname('admin.syncrolum.site');
      expect(res2.valid).toBe(false);

      const res3 = validateHostname('localhost');
      expect(res3.valid).toBe(false);
    });

    it('rejette les chaînes vides ou formats non conformes', () => {
      expect(validateHostname('').valid).toBe(false);
      expect(validateHostname('not-a-domain').valid).toBe(false);
      expect(validateHostname('http://').valid).toBe(false);
      expect(validateHostname('site..com').valid).toBe(false);
    });
  });

  describe('generateDomainVerificationInstructions', () => {
    it('génère les deux enregistrements CNAME et TXT requis avec le token cryptographique', () => {
      const token = generateVerificationToken();
      expect(token).toHaveLength(32); // 16 bytes hex

      const records = generateDomainVerificationInstructions('mon-entreprise.com', token);
      expect(records).toHaveLength(2);

      const cname = records.find((r) => r.type === 'CNAME');
      expect(cname).toBeDefined();
      expect(cname?.host).toBe('mon-entreprise.com');
      expect(cname?.value).toBe('custom.syncrolum.site.');

      const txt = records.find((r) => r.type === 'TXT');
      expect(txt).toBeDefined();
      expect(txt?.host).toBe('_syncrolum-verify.mon-entreprise.com');
      expect(txt?.value).toBe(`syncrolum-site-verification=${token}`);
    });
  });

  describe('mapDomainToDTO', () => {
    it('formate correctement le domaine Prisma en DomainDTO', () => {
      const mockDomain = {
        id: 'dom-123',
        projectId: 'proj-456',
        hostname: 'demo.com',
        verificationToken: 'token-abc',
        status: 'PENDING_DNS',
        sslEnabled: false,
        lastCheckedAt: new Date('2026-11-22T19:00:00Z'),
        lastError: null,
        createdAt: new Date('2026-11-22T18:00:00Z'),
      };

      const dto = mapDomainToDTO(mockDomain);
      expect(dto.id).toBe('dom-123');
      expect(dto.hostname).toBe('demo.com');
      expect(dto.status).toBe('PENDING_DNS');
      expect(dto.dnsRecords).toHaveLength(2);
    });
  });
});
