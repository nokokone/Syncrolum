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
  status: 'PENDING' | 'VERIFIED' | 'FAILED';
  records: ExpectedDnsRecord[];
}

export function getExpectedDnsRecords(
  domain: string,
  dkimSelector = 'syncrolum',
): ExpectedDnsRecord[] {
  const clean = domain.trim().toLowerCase();
  return [
    {
      type: 'TXT',
      name: clean,
      value: 'v=spf1 include:_spf.syncrolum.com ~all',
      purpose: 'SPF',
      isConfigured: false,
    },
    {
      type: 'TXT',
      name: `${dkimSelector}._domainkey.${clean}`,
      value: `k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC3${clean.replace(/[^a-z0-9]/g, '').slice(0, 20)}`,
      purpose: 'DKIM',
      isConfigured: false,
    },
    {
      type: 'TXT',
      name: `_dmarc.${clean}`,
      value: 'v=DMARC1; p=none; sp=none; aspf=r;',
      purpose: 'DMARC',
      isConfigured: false,
    },
  ];
}

async function withDnsTimeout<T>(promise: Promise<T>, timeoutMs = 5000): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('DNS_QUERY_TIMEOUT')), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer!);
  }
}

/**
 * Vérification DNS SPF / DKIM / DMARC avec timeout 5s et résolution native Node.js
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

  // 1. SPF
  try {
    const txtRecords = await withDnsTimeout(dns.resolveTxt(cleanDomain), 5000);
    const flattened = txtRecords.map((r) => r.join(''));
    spfVerified = flattened.some((val) => val.toLowerCase().includes('v=spf1'));
  } catch (err) {
    log.debug('[DNS Verifier] SPF non résolu', { domain: cleanDomain, err });
  }

  // 2. DKIM
  try {
    const dkimHost = `${dkimSelector}._domainkey.${cleanDomain}`;
    // Tente TXT puis CNAME
    try {
      const txtRecords = await withDnsTimeout(dns.resolveTxt(dkimHost), 5000);
      const flattened = txtRecords.map((r) => r.join(''));
      dkimVerified = flattened.some(
        (val) => val.toLowerCase().includes('v=dkim1') || val.includes('k=rsa'),
      );
    } catch {
      const cnames = await withDnsTimeout(dns.resolveCname(dkimHost), 5000);
      dkimVerified = cnames.length > 0;
    }
  } catch (err) {
    log.debug('[DNS Verifier] DKIM non résolu', { domain: cleanDomain, err });
  }

  // 3. DMARC
  try {
    const dmarcHost = `_dmarc.${cleanDomain}`;
    const txtRecords = await withDnsTimeout(dns.resolveTxt(dmarcHost), 5000);
    const flattened = txtRecords.map((r) => r.join(''));
    dmarcVerified = flattened.some((val) => val.toLowerCase().includes('v=dmarc1'));
  } catch (err) {
    log.debug('[DNS Verifier] DMARC non résolu', { domain: cleanDomain, err });
  }

  const isFullyVerified = spfVerified && dkimVerified;
  const status: 'PENDING' | 'VERIFIED' | 'FAILED' = isFullyVerified ? 'VERIFIED' : 'PENDING';

  await prisma.emailDomain.update({
    where: { id: domainId },
    data: {
      spfVerified,
      dkimVerified,
      dmarcVerified,
      status,
      verifiedAt: isFullyVerified ? new Date() : null,
    },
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
    status,
    records: expectedRecords,
  };
}
