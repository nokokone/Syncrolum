import * as cheerio from 'cheerio';
import type { SourceParser, ParsedDocumentResult } from './types';

/**
 * Valide et garantit qu'une URL est publique et sécurisée contre les attaques SSRF
 * (Server-Side Request Forgery). Bloque formellement localhost, les IP privées
 * RFC 1918, le link-local cloud metadata (169.254.169.254) et les protocoles dangereux.
 */
export function assertSafePublicUrl(urlStr: string): URL {
  if (!urlStr || typeof urlStr !== 'string') {
    throw new Error('SSRF_BLOCKED: URL manquante ou invalide');
  }

  let parsed: URL;
  try {
    parsed = new URL(urlStr.trim());
  } catch {
    throw new Error("SSRF_BLOCKED: Syntaxe d'URL invalide");
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`SSRF_BLOCKED: Protocole non autorisé (${parsed.protocol})`);
  }

  const hostname = parsed.hostname.toLowerCase();

  // 1. Noms d'hôtes locaux évidents
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '::1' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local')
  ) {
    throw new Error('SSRF_BLOCKED: Hôte local non autorisé');
  }

  // 2. AWS / GCP / Azure Metadata IP (169.254.169.254)
  if (hostname === '169.254.169.254' || hostname.startsWith('169.254.')) {
    throw new Error(
      'SSRF_BLOCKED: Accès interdit au service de métadonnées cloud (169.254.169.254)',
    );
  }

  // 3. Plages IP privées IPv4 (RFC 1918) et Loopback (127.0.0.0/8)
  const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const p1 = parseInt(ipv4Match[1] ?? '0', 10);
    const p2 = parseInt(ipv4Match[2] ?? '0', 10);

    // 127.0.0.0/8 (Loopback)
    if (p1 === 127) {
      throw new Error('SSRF_BLOCKED: Plage de loopback 127.0.0.0/8 interdite');
    }

    // 10.0.0.0/8 (Privé)
    if (p1 === 10) {
      throw new Error('SSRF_BLOCKED: Plage privée 10.0.0.0/8 interdite');
    }

    // 172.16.0.0/12 (Privé)
    if (p1 === 172 && p2 >= 16 && p2 <= 31) {
      throw new Error('SSRF_BLOCKED: Plage privée 172.16.0.0/12 interdite');
    }

    // 192.168.0.0/16 (Privé)
    if (p1 === 192 && p2 === 168) {
      throw new Error('SSRF_BLOCKED: Plage privée 192.168.0.0/16 interdite');
    }

    // 0.0.0.0/8
    if (p1 === 0) {
      throw new Error('SSRF_BLOCKED: Adresse 0.0.0.0 interdite');
    }
  }

  // 4. Plages IP privées IPv6
  if (
    hostname.startsWith('fe80:') ||
    hostname.startsWith('fc00:') ||
    hostname.startsWith('fd00:') ||
    hostname === '::'
  ) {
    throw new Error('SSRF_BLOCKED: Adresse IPv6 privée ou locale interdite');
  }

  return parsed;
}

export class WebParser implements SourceParser {
  private static MAX_BYTES = 5 * 1024 * 1024; // 5 Mo max
  private static TIMEOUT_MS = 10_000; // 10 secondes max

  async parse(input: { url?: string | undefined }): Promise<ParsedDocumentResult> {
    if (!input.url) {
      throw new Error("URL requise pour l'ingestion Web");
    }

    const safeUrl = assertSafePublicUrl(input.url);

    const response = await fetch(safeUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'Syncrolum-AI-Engine/2.0 (Knowledge Ingestion; +https://syncrolum.com)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(WebParser.TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Échec HTTP lors du scraping (${response.status} ${response.statusText})`);
    }

    const contentLength = response.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > WebParser.MAX_BYTES) {
      throw new Error('Page Web trop volumineuse (> 5 Mo)');
    }

    const html = await response.text();
    if (html.length > WebParser.MAX_BYTES) {
      throw new Error('Contenu HTML téléchargé trop volumineux (> 5 Mo)');
    }

    const $ = cheerio.load(html);

    // Suppression des éléments non sémantiques ou bruités
    $('script, style, nav, footer, noscript, iframe, header, svg').remove();

    const pageTitle = $('title').first().text().trim() || safeUrl.hostname;

    // Extraction du texte structuré du corps de page
    const rawText = $('body').text();
    const cleanedText = rawText
      .replace(/\s+/g, ' ')
      .replace(/(\n\s*)+/g, '\n')
      .trim();

    if (!cleanedText || cleanedText.length < 20) {
      return {
        text: '',
        title: pageTitle,
        needsReview: true,
        reviewReason: 'Page Web sans contenu textuel exploitable (JavaScript requis ou page vide)',
        metadata: { sourceUrl: safeUrl.toString() },
      };
    }

    return {
      text: cleanedText,
      title: pageTitle,
      metadata: {
        sourceUrl: safeUrl.toString(),
        crawledAt: new Date().toISOString(),
      },
    };
  }
}
