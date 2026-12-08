/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * SYNCROLUM AI STUDIO — Domain Verifier
 * Validation de format de domaine, génération des enregistrements DNS et vérification automatique.
 */

import dns from 'node:dns';
import crypto from 'node:crypto';
import { prisma } from '@/lib/server/prisma';
import type {
  DnsRecordInstruction,
  DomainDTO,
  DomainStatus,
  DomainVerificationResult,
} from './types';

const RESERVED_DOMAINS = new Set([
  'syncrolum.com',
  'syncrolum.site',
  'syncrolum.app',
  'syncrolum.net',
  'localhost',
  '127.0.0.1',
  'vercel.app',
  'netlify.app',
  'pages.dev',
]);

const CANONICAL_CNAME_TARGET = 'custom.syncrolum.site.';

/**
 * Valide et normalise le nom d'hôte saisi par l'utilisateur
 */
export function validateHostname(rawHostname: string): {
  valid: boolean;
  normalizedHostname: string;
  error?: string | undefined;
} {
  if (!rawHostname || typeof rawHostname !== 'string') {
    return {
      valid: false,
      normalizedHostname: '',
      error: 'Le nom de domaine ne peut pas être vide.',
    };
  }

  // Retirer les protocoles http:// ou https:// et les chemins /
  const hostname = rawHostname
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\.+$/, '');

  // Regex FQDN RFC 1035 / RFC 1123
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  if (!domainRegex.test(hostname)) {
    return {
      valid: false,
      normalizedHostname: hostname,
      error:
        'Format de domaine invalide (ex. attendu : "mon-site.com" ou "boutique.mon-entreprise.com").',
    };
  }

  // Vérifier les domaines réservés
  for (const reserved of RESERVED_DOMAINS) {
    if (hostname === reserved || hostname.endsWith(`.${reserved}`)) {
      return {
        valid: false,
        normalizedHostname: hostname,
        error: `Le domaine "${hostname}" est réservé ou restreint par l'infrastructure Syncrolum.`,
      };
    }
  }

  return { valid: true, normalizedHostname: hostname };
}

/**
 * Génère un token cryptographique de vérification de propriété de domaine
 */
export function generateVerificationToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Génère les instructions DNS à afficher à l'utilisateur
 */
export function generateDomainVerificationInstructions(
  hostname: string,
  verificationToken: string,
): DnsRecordInstruction[] {
  return [
    {
      type: 'CNAME',
      host: hostname,
      value: CANONICAL_CNAME_TARGET,
      purpose:
        "Routage du trafic web public vers l'infrastructure haute disponibilité de Syncrolum",
    },
    {
      type: 'TXT',
      host: `_syncrolum-verify.${hostname}`,
      value: `syncrolum-site-verification=${verificationToken}`,
      purpose: 'Preuve cryptographique de propriété du nom de domaine',
    },
  ];
}

/**
 * Effectue la vérification réelle des enregistrements DNS (CNAME et TXT)
 */
export async function verifyDomainDns(params: {
  domainId: string;
  projectId: string;
  organizationId: string;
}): Promise<DomainVerificationResult> {
  const { domainId, projectId, organizationId } = params;

  const domain = await prisma.aIStudioDomain.findFirst({
    where: { id: domainId, projectId, organizationId },
  });

  if (!domain) {
    throw new Error('Domaine personnalisé introuvable.');
  }

  const { hostname, verificationToken } = domain;
  const expectedTxt = `syncrolum-site-verification=${verificationToken}`;
  const txtHostname = `_syncrolum-verify.${hostname}`;

  let cnameMatches = false;
  let txtMatches = false;
  let detectedCname: string | undefined = undefined;
  let detectedTxt: string[] | undefined = undefined;
  let failureReason: string | null = null;

  // 1. Vérification TXT
  try {
    const txtRecords = await dns.promises.resolveTxt(txtHostname);
    // resolveTxt retourne un tableau de tableaux de chaînes (pour les segments TXT)
    detectedTxt = txtRecords.map((chunk) => chunk.join(''));
    txtMatches = detectedTxt.some((val) => val.trim() === expectedTxt);
  } catch (err: any) {
    if (err.code === 'ENODATA' || err.code === 'ENOTFOUND') {
      failureReason = `Enregistrement TXT absent pour ${txtHostname}.`;
    } else {
      failureReason = `Erreur de résolution DNS TXT (${err.code || err.message}).`;
    }
  }

  // 2. Vérification CNAME (ou résolution A si applicable)
  try {
    const cnames = await dns.promises.resolveCname(hostname);
    if (cnames && cnames.length > 0 && cnames[0]) {
      detectedCname = cnames[0];
      const normalizedDetected = detectedCname.toLowerCase().replace(/\.+$/, '');
      const normalizedTarget = CANONICAL_CNAME_TARGET.toLowerCase().replace(/\.+$/, '');
      cnameMatches = normalizedDetected === normalizedTarget;
    }
  } catch (err: any) {
    // Si pas de CNAME, certains sous-domaines utilisent un ALIAS ou A
    if (!cnameMatches && (err.code === 'ENODATA' || err.code === 'ENOTFOUND')) {
      if (!failureReason) {
        failureReason = `Enregistrement CNAME pointant vers ${CANONICAL_CNAME_TARGET} non détecté pour ${hostname}.`;
      }
    }
  }

  const success = txtMatches && cnameMatches;
  let newStatus: DomainStatus = 'PENDING_DNS';

  if (success) {
    newStatus = 'VERIFIED';
  } else if (txtMatches && !cnameMatches) {
    // TXT vérifié, en attente de propagation du CNAME
    newStatus = 'PENDING_DNS';
    failureReason = `Preuve de propriété TXT validée ! Veuillez maintenant configurer l'enregistrement CNAME pointant vers ${CANONICAL_CNAME_TARGET}.`;
  } else {
    newStatus = 'PENDING_DNS';
  }

  // 3. Mise à jour en base de données
  await prisma.aIStudioDomain.update({
    where: { id: domain.id },
    data: {
      status: newStatus,
      sslEnabled: success,
      lastCheckedAt: new Date(),
      lastError: success ? null : failureReason,
    },
  });

  return {
    success,
    status: newStatus,
    message: success
      ? `Le domaine ${hostname} a été vérifié avec succès et est prêt à recevoir le trafic !`
      : failureReason ||
        "Propagation DNS en cours. Les modifications peuvent prendre jusqu'à 24h selon votre registraire.",
    cnameMatches,
    txtMatches,
    detectedCname,
    detectedTxt,
  };
}

/**
 * Convertit un domaine de la base en DomainDTO avec instructions DNS
 */
export function mapDomainToDTO(domain: any): DomainDTO {
  return {
    id: domain.id,
    projectId: domain.projectId,
    hostname: domain.hostname,
    verificationToken: domain.verificationToken,
    status: domain.status,
    sslEnabled: domain.sslEnabled,
    lastCheckedAt: domain.lastCheckedAt ? domain.lastCheckedAt.toISOString() : null,
    lastError: domain.lastError,
    createdAt: domain.createdAt.toISOString(),
    dnsRecords: generateDomainVerificationInstructions(domain.hostname, domain.verificationToken),
  };
}
