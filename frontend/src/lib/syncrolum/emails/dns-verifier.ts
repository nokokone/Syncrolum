import dns from 'node:dns/promises';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';

export interface ExpectedDnsRecord {
  type: 'TXT' | 'CNAME';
  name: string;
  value: string;
  purpose: 'SPF' | 'DKIM' | 'DMARC';
  isConfigured: boolean;
}

export interface DomainDnsCheckResult {
  domain: string;
  spfVerified: boolean;
  dkimVerified: boolean;
  dmarcVerified: boolean;
  isFullyVerified: boolean;
  records: ExpectedDnsRecord[];
}

/**
 * Génère les enregistrements DNS attendus pour un domaine expéditeur.
 */
export function getExpectedDnsRecords(
  domain: string,
  dkimSelector: string = 'syncrolum',
): ExpectedDnsRecord[] {
  const cleanDomain = domain.trim().toLowerCase();
  return [
    {
      type: 'TXT',
      name: cleanDomain,
      value: 'v=spf1 include:_spf.syncrolum.com ~all',
      purpose: 'SPF',
      isConfigured: false,
    },
    {
      type: 'TXT',
      name: `${dkimSelector}._domainkey.${cleanDomain}`,
      value: `k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC3${cleanDomain.replace(/[^a-z0-9]/g, '').slice(0, 20)}`,
      purpose: 'DKIM',
      isConfigured: false,
    },
    {
      type: 'TXT',
      name: `_dmarc.${cleanDomain}`,
      value: `v=DMARC1; p=none; sp=none; aspf=r;`,
      purpose: 'DMARC',
      isConfigured: false,
    },
  ];
}

/**
 * Vérifie automatiquement la propagation DNS (SPF, DKIM, DMARC) via les APIs Node.js natives.
 */
export async function verifyDomainDns(domainId: string): Promise<DomainDnsCheckResult> {
  const emailDomain = await prisma.emailDomain.findUnique({
    where: { id: domainId },
  });

  if (!emailDomain) {
    throw new Error(`Domaine d'envoi introuvable (ID: ${domainId})`);
  }

  const { domain, dkimSelector } = emailDomain;
  const cleanDomain = domain.trim().toLowerCase();

  let spfVerified = false;
  let dkimVerified = false;
  let dmarcVerified = false;

  // 1. Vérification SPF sur le domaine racine/sous-domaine
  try {
    const txtRecords = await dns.resolveTxt(cleanDomain);
    const flattened = txtRecords.map((r) => r.join(''));
    spfVerified = flattened.some((val) => val.toLowerCase().includes('v=spf1'));
  } catch (err) {
    log.debug('[DNS Verifier] Erreur résolution SPF', { domain: cleanDomain, err });
  }

  // 2. Vérification DKIM sur selector._domainkey.domain
  try {
    const dkimHost = `${dkimSelector}._domainkey.${cleanDomain}`;
    const txtRecords = await dns.resolveTxt(dkimHost);
    const flattened = txtRecords.map((r) => r.join(''));
    dkimVerified = flattened.some(
      (val) => val.toLowerCase().includes('v=dkim1') || val.includes('k=rsa'),
    );
  } catch (err) {
    log.debug('[DNS Verifier] Erreur résolution DKIM', { domain: cleanDomain, err });
  }

  // 3. Vérification DMARC sur _dmarc.domain
  try {
    const dmarcHost = `_dmarc.${cleanDomain}`;
    const txtRecords = await dns.resolveTxt(dmarcHost);
    const flattened = txtRecords.map((r) => r.join(''));
    dmarcVerified = flattened.some((val) => val.toLowerCase().includes('v=dmarc1'));
  } catch (err) {
    log.debug('[DNS Verifier] Erreur résolution DMARC', { domain: cleanDomain, err });
  }

  const isFullyVerified = spfVerified && dkimVerified; // DMARC est recommandé mais SPF+DKIM valide l'expédition
  const newStatus = isFullyVerified ? 'VERIFIED' : 'PENDING';

  // Mise à jour de la base de données
  await prisma.emailDomain.update({
    where: { id: domainId },
    data: {
      spfVerified,
      dkimVerified,
      dmarcVerified,
      status: newStatus,
      verifiedAt: isFullyVerified ? new Date() : null,
    },
  });

  log.info('[DNS Verifier] Bilan vérification domaine', {
    domain: cleanDomain,
    spfVerified,
    dkimVerified,
    dmarcVerified,
    status: newStatus,
  });

  const expectedRecords = getExpectedDnsRecords(cleanDomain, dkimSelector).map((rec) => {
    let configured = false;
    if (rec.purpose === 'SPF') configured = spfVerified;
    if (rec.purpose === 'DKIM') configured = dkimVerified;
    if (rec.purpose === 'DMARC') configured = dmarcVerified;
    return { ...rec, isConfigured: configured };
  });

  return {
    domain: cleanDomain,
    spfVerified,
    dkimVerified,
    dmarcVerified,
    isFullyVerified,
    records: expectedRecords,
  };
}
