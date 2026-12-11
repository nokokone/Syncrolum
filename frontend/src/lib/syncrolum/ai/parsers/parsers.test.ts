import { describe, it, expect, vi } from 'vitest';
import { assertSafePublicUrl, WebParser } from './web-parser';
import { OfficeParser } from './office-parser';
import { YoutubeParser } from './youtube-parser';
import { PdfOcrFallbackParser } from './pdf-ocr-fallback';

describe('Multi-Source Parsers — Security & Extraction Tests', () => {
  describe('SSRF Protection (assertSafePublicUrl)', () => {
    it('bloque les protocoles non HTTP/HTTPS', () => {
      expect(() => assertSafePublicUrl('file:///etc/passwd')).toThrow(/Protocole non autorisé/);
      expect(() => assertSafePublicUrl('ftp://example.com/file')).toThrow(/Protocole non autorisé/);
      expect(() => assertSafePublicUrl('gopher://evil.com')).toThrow(/Protocole non autorisé/);
    });

    it('bloque les adresses de boucle locale (localhost, 127.0.0.1)', () => {
      expect(() => assertSafePublicUrl('http://localhost:3000')).toThrow(/Hôte local non autorisé/);
      expect(() => assertSafePublicUrl('http://127.0.0.1/admin')).toThrow(
        /Hôte local non autorisé/,
      );
      expect(() => assertSafePublicUrl('http://127.0.1.1:8080')).toThrow(/Plage de loopback/);
    });

    it('bloque les métadonnées cloud (169.254.169.254 / link-local)', () => {
      expect(() => assertSafePublicUrl('http://169.254.169.254/latest/meta-data')).toThrow(
        /métadonnées cloud/,
      );
    });

    it('bloque les plages d’adresses privées RFC 1918 (10.x, 192.168.x, 172.16.x)', () => {
      expect(() => assertSafePublicUrl('http://10.0.0.1/internal')).toThrow(/Plage privée/);
      expect(() => assertSafePublicUrl('http://192.168.1.50/dashboard')).toThrow(/Plage privée/);
      expect(() => assertSafePublicUrl('http://172.20.0.5/api')).toThrow(/Plage privée/);
    });

    it('autorise une URL publique valide en HTTPS', () => {
      const parsed = assertSafePublicUrl('https://syncrolum.com/docs/guide');
      expect(parsed.hostname).toBe('syncrolum.com');
      expect(parsed.protocol).toBe('https:');
    });
  });

  describe('WebParser — Extraction Cheerio & Sécurité', () => {
    it('supprime scripts, styles, navs et footers et extrait le texte utile', async () => {
      const sampleHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Page de Démonstration MLM</title>
            <style>body { color: red; }</style>
            <script>console.log('malicious script');</script>
          </head>
          <body>
            <nav><a href="/">Accueil</a><a href="/login">Connexion</a></nav>
            <main>
              <h1>Opportunité d'affaires et Produits de Santé</h1>
              <p>Découvrez notre gamme exclusive de compléments nutritionnels et démarrez votre activité sous 48h.</p>
            </main>
            <footer>Droits réservés 2026</footer>
          </body>
        </html>
      `;

      // Mock du fetch global pour tester WebParser
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-length': '500' }),
        text: async () => sampleHtml,
      } as Response);

      const parser = new WebParser();
      const result = await parser.parse({ url: 'https://syncrolum.com/article' });

      expect(result.title).toBe('Page de Démonstration MLM');
      expect(result.text).toContain("Opportunité d'affaires et Produits de Santé");
      expect(result.text).toContain('Découvrez notre gamme exclusive');
      expect(result.text).not.toContain('malicious script');
      expect(result.text).not.toContain('color: red');

      fetchSpy.mockRestore();
    });
  });

  describe('OfficeParser — Fichiers TXT & MD', () => {
    it('extrait fidèlement les fichiers texte UTF-8', async () => {
      const textContent = '# Plan 48h\n1. Commander le pack\n2. Inviter 5 prospects';
      const buf = Buffer.from(textContent, 'utf-8');

      const parser = new OfficeParser();
      const result = await parser.parse({ buffer: buf, filename: 'plan.md' });

      expect(result.text).toBe(textContent);
      expect(result.title).toBe('plan.md');
      expect(result.metadata?.format).toBe('text');
    });
  });

  describe('YoutubeParser — Extraction ID & Transcript', () => {
    it('extrait correctement l’ID de vidéo depuis différents formats d’URL YouTube', () => {
      expect(YoutubeParser.extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
        'dQw4w9WgXcQ',
      );
      expect(YoutubeParser.extractVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
      expect(YoutubeParser.extractVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(
        'dQw4w9WgXcQ',
      );
      expect(YoutubeParser.extractVideoId('https://example.com/video')).toBeNull();
    });
  });

  describe('PdfOcrFallbackParser — Détection Scans sans calque texte', () => {
    it('marque NEEDS_REVIEW quand le texte extrait est inférieur à 30 caractères', async () => {
      // Buffer avec faux PDF court
      const shortBuf = Buffer.from('PDF court');
      const parser = new PdfOcrFallbackParser();
      const result = await parser.parse({ buffer: shortBuf, filename: 'scan_court.pdf' });

      expect(result.needsReview).toBe(true);
      expect(result.reviewReason).toBeDefined();
    });
  });
});
