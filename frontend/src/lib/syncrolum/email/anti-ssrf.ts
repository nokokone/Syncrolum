import dns from 'node:dns/promises';
import net from 'node:net';

export class SmtpHostSsrfError extends Error {
  constructor(
    public host: string,
    public ip: string,
  ) {
    super(`Hôte SMTP interdit (adresse IP privée ou loopback détectée : ${ip})`);
    this.name = 'SmtpHostSsrfError';
  }
}

/**
 * Vérifie si une adresse IPv4 appartient à une plage privée / réservée / loopback / metadata
 */
function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // Malformée = bloquée
  }

  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 (Loopback)
  if (a === 10) return true; // 10.0.0.0/8 (Privé RFC 1918)
  if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (Privé RFC 1918)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (Privé RFC 1918)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (Link-Local & Cloud Metadata)

  return false;
}

/**
 * Vérifie si une adresse IPv6 est privée ou loopback
 */
function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;

  // Unique local fc00::/7 ou fd00::/8
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;

  // Link-local fe80::/10
  if (
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true;
  }

  // IPv4-mapped IPv6 (::ffff:127.0.0.1)
  if (normalized.startsWith('::ffff:')) {
    const v4 = normalized.replace('::ffff:', '');
    return isPrivateIpv4(v4);
  }

  return false;
}

/**
 * Valide qu'un hôte SMTP cible n'est ni localhost ni une adresse réseau interne privée.
 * Protège les conteneurs et les microservices contre les attaques SSRF.
 */
export async function assertSafeSmtpHost(host: string): Promise<boolean> {
  const trimmed = host.trim().toLowerCase();

  // 1. Rejet textuel immédiat des noms d'hôtes locaux
  if (
    trimmed === 'localhost' ||
    trimmed.endsWith('.local') ||
    trimmed.endsWith('.internal') ||
    trimmed.endsWith('.localhost')
  ) {
    throw new SmtpHostSsrfError(host, 'localhost');
  }

  // 2. Si c'est directement une IP
  const ipType = net.isIP(trimmed);
  if (ipType === 4) {
    if (isPrivateIpv4(trimmed)) {
      throw new SmtpHostSsrfError(host, trimmed);
    }
    return true;
  }
  if (ipType === 6) {
    if (isPrivateIpv6(trimmed)) {
      throw new SmtpHostSsrfError(host, trimmed);
    }
    return true;
  }

  // 3. Résolution DNS de tous les enregistrements A / AAAA
  try {
    const addresses = await dns.lookup(trimmed, { all: true });
    for (const entry of addresses) {
      if (entry.family === 4 && isPrivateIpv4(entry.address)) {
        throw new SmtpHostSsrfError(host, entry.address);
      }
      if (entry.family === 6 && isPrivateIpv6(entry.address)) {
        throw new SmtpHostSsrfError(host, entry.address);
      }
    }
  } catch (err: unknown) {
    if (err instanceof SmtpHostSsrfError) throw err;
    throw new Error(
      `Impossible de résoudre l'hôte SMTP ${host} : ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  return true;
}
