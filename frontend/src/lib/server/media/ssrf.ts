import dns from 'node:dns/promises';
import net from 'node:net';

/**
 * Validates a target URL against SSRF attacks.
 * Rejects:
 * - Protocols other than http: and https:
 * - Localhost, loopback (127.0.0.0/8, ::1)
 * - RFC 1918 private IPv4 networks (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16)
 * - Link-local and cloud metadata IPs (169.254.0.0/16, ::ffff:169.254.169.254)
 * - Carrier-grade NAT (100.64.0.0/10)
 * - Multicast and reserved ranges (224.0.0.0/4, 240.0.0.0/4)
 * - IPv6 ULA (fc00::/7) and link-local (fe80::/10)
 */

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SsrfError';
  }
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true; // Malformed IP is treated as unsafe
  }

  const [a, b] = parts;

  // 0.0.0.0/8 (Current network)
  if (a === 0) return true;

  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;

  // 10.0.0.0/8 (Private)
  if (a === 10) return true;

  // 172.16.0.0/12 (Private)
  if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;

  // 192.168.0.0/16 (Private)
  if (a === 192 && b === 168) return true;

  // 169.254.0.0/16 (Link-local & AWS/GCP/Azure metadata 169.254.169.254)
  if (a === 169 && b === 254) return true;

  // 100.64.0.0/10 (Shared / Carrier-grade NAT)
  if (a === 100 && b !== undefined && b >= 64 && b <= 127) return true;

  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (a === 192 && b === 0 && parts[2] === 0) return true;

  // 192.0.2.0/24 (TEST-NET-1), 198.51.100.0/24 (TEST-NET-2), 203.0.113.0/24 (TEST-NET-3)
  if (a === 192 && b === 0 && parts[2] === 2) return true;
  if (a === 198 && b === 51 && parts[2] === 100) return true;
  if (a === 203 && b === 0 && parts[2] === 113) return true;

  // 198.18.0.0/15 (Benchmarking)
  if (a === 198 && b !== undefined && (b === 18 || b === 19)) return true;

  // 224.0.0.0/4 (Multicast) & 240.0.0.0/4 (Reserved / Future)
  if (a !== undefined && a >= 224) return true;

  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();

  // Loopback (::1) & Unspecified (::)
  if (normalized === '::1' || normalized === '::') return true;

  // IPv4-mapped IPv6 (::ffff:192.0.2.128 or ::ffff:c000:0280)
  if (normalized.startsWith('::ffff:')) {
    const rawV4 = normalized.slice(7);
    if (net.isIPv4(rawV4)) {
      return isPrivateIPv4(rawV4);
    }
  }

  // Unique Local Address (fc00::/7) -> fc.. and fd..
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;

  // Link-local unicast (fe80::/10) -> fe8, fe9, fea, feb
  if (/^fe[89ab]/i.test(normalized)) return true;

  // Multicast (ff00::/8)
  if (normalized.startsWith('ff')) return true;

  return false;
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  if (net.isIPv6(ip)) return isPrivateIPv6(ip);
  return true; // Unknown IP version is treated as unsafe
}

/**
 * Validates a media URL. Throws SsrfError if insecure or resolves to a private IP.
 * Returns the parsed URL object.
 */
export async function assertSafeMediaUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SsrfError('URL invalide.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SsrfError('Protocole non autorisé. Seuls HTTP et HTTPS sont acceptés.');
  }

  const hostname = parsed.hostname.toLowerCase();

  // Hostname string checks
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.lan') ||
    hostname === '0.0.0.0' ||
    hostname === '127.0.0.1' ||
    hostname === '::1'
  ) {
    throw new SsrfError('Accès interdit aux adresses locales ou privées.');
  }

  // Direct IP address in hostname
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new SsrfError('Accès interdit aux plages IP privées ou réservées.');
    }
  }

  // DNS lookup verification to prevent DNS rebinding to private IPs
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      throw new SsrfError('Hôte introuvable ou injoignable.');
    }
    for (const record of records) {
      if (isPrivateIp(record.address)) {
        throw new SsrfError('Résolution DNS interdite vers une adresse IP privée.');
      }
    }
  } catch (err: unknown) {
    if (err instanceof SsrfError) throw err;
    throw new SsrfError('Impossible de résoudre le nom de domaine.');
  }

  return parsed;
}
