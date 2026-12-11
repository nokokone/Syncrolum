import { describe, it, expect } from 'vitest';
import { assertSafePublicUrl, injectTrackingSnippets } from '../external-connectors';

describe('Mission 007 — Connectors & Anti-SSRF Validation', () => {
  describe('assertSafePublicUrl (Anti-SSRF Protection)', () => {
    it('accepts legitimate public HTTPS and HTTP URLs', () => {
      expect(() => assertSafePublicUrl('https://hook.eu1.make.com/abcdef123456')).not.toThrow();
      expect(() => assertSafePublicUrl('https://api.stripe.com/v1/webhook')).not.toThrow();
      expect(() =>
        assertSafePublicUrl('http://webhook.site/550e8400-e29b-41d4-a716-446655440000'),
      ).not.toThrow();
    });

    it('rejects invalid or non-http protocols', () => {
      expect(() => assertSafePublicUrl('ftp://ftp.example.com')).toThrow(/Protocole non autorisé/);
      expect(() => assertSafePublicUrl('file:///etc/passwd')).toThrow(/Protocole non autorisé/);
      expect(() => assertSafePublicUrl('javascript:alert(1)')).toThrow(/Protocole non autorisé/);
      expect(() => assertSafePublicUrl('not-a-valid-url')).toThrow(/URL invalide/);
    });

    it('blocks localhost and loopback targets strictly', () => {
      expect(() => assertSafePublicUrl('http://localhost:3000')).toThrow(/anti-SSRF/);
      expect(() => assertSafePublicUrl('http://127.0.0.1:8080/admin')).toThrow(/anti-SSRF/);
      expect(() => assertSafePublicUrl('http://0.0.0.0/')).toThrow(/anti-SSRF/);
      expect(() => assertSafePublicUrl('http://myhost.localhost/')).toThrow(/anti-SSRF/);
    });

    it('blocks RFC 1918 private IPv4 subnets', () => {
      // 10.0.0.0/8
      expect(() => assertSafePublicUrl('http://10.0.0.1/private')).toThrow(/10\.0\.0\.0\/8/);
      // 172.16.0.0/12
      expect(() => assertSafePublicUrl('http://172.16.0.5/api')).toThrow(/172\.16\.0\.0\/12/);
      expect(() => assertSafePublicUrl('http://172.31.255.255/api')).toThrow(/172\.16\.0\.0\/12/);
      // 192.168.0.0/16
      expect(() => assertSafePublicUrl('http://192.168.1.1/router')).toThrow(/192\.168\.0\.0\/16/);
    });

    it('blocks Cloud metadata service IP (169.254.169.254)', () => {
      expect(() => assertSafePublicUrl('http://169.254.169.254/latest/meta-data/')).toThrow(
        /métadonnées cloud interdite/,
      );
    });
  });

  describe('injectTrackingSnippets', () => {
    const baseHtml = `<!DOCTYPE html><html><head><title>Test Page</title></head><body><h1>Hello World</h1></body></html>`;

    it('injects Google Analytics with valid G-ID', () => {
      const integrations = [
        {
          provider: 'GOOGLE_ANALYTICS',
          enabled: true,
          configJson: { measurementId: 'G-ABC1234567', anonymizeIp: true },
        },
      ];

      const output = injectTrackingSnippets(baseHtml, integrations);
      expect(output).toContain('googletagmanager.com/gtag/js?id=G-ABC1234567');
      expect(output).toContain("gtag('config', 'G-ABC1234567'");
    });

    it('injects Meta Pixel with valid numeric ID', () => {
      const integrations = [
        {
          provider: 'META_PIXEL',
          enabled: true,
          configJson: { pixelId: '987654321012345', trackPageView: true },
        },
      ];

      const output = injectTrackingSnippets(baseHtml, integrations);
      expect(output).toContain("fbq('init', '987654321012345')");
      expect(output).toContain("fbq('track', 'PageView')");
    });

    it('injects WhatsApp Click-to-Chat floating widget', () => {
      const integrations = [
        {
          provider: 'WHATSAPP',
          enabled: true,
          configJson: { phoneNumber: '+2250701020304', defaultMessage: 'Salut Syncrolum' },
        },
      ];

      const output = injectTrackingSnippets(baseHtml, integrations);
      expect(output).toContain('https://wa.me/2250701020304?text=Salut%20Syncrolum');
      expect(output).toContain('position: fixed; bottom: 20px;');
    });

    it('ignores invalid or malicious IDs to prevent XSS injection', () => {
      const integrations = [
        {
          provider: 'GOOGLE_ANALYTICS',
          enabled: true,
          configJson: { measurementId: '"><script>alert(1)</script>' },
        },
        {
          provider: 'META_PIXEL',
          enabled: true,
          configJson: { pixelId: "'; alert('xss'); //" },
        },
      ];

      const output = injectTrackingSnippets(baseHtml, integrations);
      expect(output).not.toContain('<script>alert(1)</script>');
      expect(output).not.toContain("alert('xss')");
    });
  });
});
