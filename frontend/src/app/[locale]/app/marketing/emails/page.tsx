import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { getExpectedDnsRecords } from '@/lib/syncrolum/emails/dns-verifier';
import {
  EmailsClient,
  type EmailLogItem,
  type EmailDomainItem,
  type EmailSmtpConfigItem,
  type EmailApiKeyItem,
  type EmailStats,
} from './EmailsClient';

export const dynamic = 'force-dynamic';

export default async function EmailsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let initialLogs: EmailLogItem[] = [];
  let initialDomains: EmailDomainItem[] = [];
  let initialSmtp: EmailSmtpConfigItem | null = null;
  let initialKeys: EmailApiKeyItem[] = [];
  let stats: EmailStats = {
    totalSent: 0,
    deliveredCount: 0,
    openRate: 0,
    clickRate: 0,
    avgLatencyMs: 0,
  };

  try {
    const [rawLogs, rawDomains, rawSmtp, rawKeys, logCounts] = await Promise.all([
      prisma.emailLog.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.emailDomain.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.emailSmtpConfig.findFirst({
        where: { organizationId: org.id },
        orderBy: { priority: 'asc' },
      }),
      prisma.emailApiKey.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          keyPrefix: true,
          lastUsedAt: true,
          revokedAt: true,
          createdAt: true,
        },
      }),
      prisma.emailLog.aggregate({
        where: { organizationId: org.id },
        _count: { id: true },
        _avg: { latencyMs: true },
      }),
    ]);

    initialLogs = rawLogs.map((l) => ({
      id: l.id,
      fromEmail: l.fromEmail,
      toEmail: l.toEmail,
      subject: l.subject,
      htmlSnapshot: l.htmlSnapshot,
      status: l.status,
      providerUsed: l.providerUsed,
      providerMessageId: l.providerMessageId,
      latencyMs: l.latencyMs,
      openCount: l.openCount,
      clickCount: l.clickCount,
      errorMessage: l.errorMessage,
      createdAt: l.createdAt.toISOString(),
    }));

    initialDomains = rawDomains.map((d) => ({
      id: d.id,
      domain: d.domain,
      status: d.status,
      dkimSelector: d.dkimSelector,
      spfVerified: d.spfVerified,
      dkimVerified: d.dkimVerified,
      dmarcVerified: d.dmarcVerified,
      verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
      createdAt: d.createdAt.toISOString(),
      expectedRecords: getExpectedDnsRecords(d.domain, d.dkimSelector).map((rec) => {
        let configured = false;
        if (rec.purpose === 'SPF') configured = d.spfVerified;
        if (rec.purpose === 'DKIM') configured = d.dkimVerified;
        if (rec.purpose === 'DMARC') configured = d.dmarcVerified;
        return { ...rec, isConfigured: configured };
      }),
    }));

    if (rawSmtp) {
      initialSmtp = {
        id: rawSmtp.id,
        providerLabel: rawSmtp.providerLabel,
        host: rawSmtp.host,
        port: rawSmtp.port,
        secure: rawSmtp.secure,
        username: rawSmtp.username,
        fromName: rawSmtp.fromName,
        fromEmail: rawSmtp.fromEmail,
        isVerified: rawSmtp.isVerified,
        lastTestedAt: rawSmtp.lastTestedAt ? rawSmtp.lastTestedAt.toISOString() : null,
        updatedAt: rawSmtp.updatedAt.toISOString(),
      };
    }

    initialKeys = rawKeys.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
      revokedAt: k.revokedAt ? k.revokedAt.toISOString() : null,
      createdAt: k.createdAt.toISOString(),
    }));

    const totalSent = logCounts._count.id || 0;
    const deliveredCount = rawLogs.filter((l) =>
      ['SENT', 'DELIVERED', 'OPENED', 'CLICKED'].includes(l.status),
    ).length;
    const openedCount = rawLogs.filter((l) => l.openCount > 0 || l.status === 'OPENED').length;
    const clickedCount = rawLogs.filter((l) => l.clickCount > 0 || l.status === 'CLICKED').length;

    stats = {
      totalSent,
      deliveredCount,
      openRate: deliveredCount > 0 ? (openedCount / deliveredCount) * 100 : 0,
      clickRate: deliveredCount > 0 ? (clickedCount / deliveredCount) * 100 : 0,
      avgLatencyMs: Math.round(logCounts._avg.latencyMs || 0),
    };
  } catch (err) {
    console.error('Failed to load email engine initial state:', err);
  }

  return (
    <EmailsClient
      initialLogs={initialLogs}
      initialDomains={initialDomains}
      initialSmtp={initialSmtp}
      initialKeys={initialKeys}
      stats={stats}
      orgSlug={org.slug}
    />
  );
}
