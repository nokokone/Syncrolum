export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { smartSendEmailWithFailover } from '@/lib/syncrolum/email/smart-failover-router';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';

export async function GET(req: NextRequest): Promise<Response> {
  // Fix E-01 (voir .planning/AUDIT_SECURITE.md) : fail-closed si CRON_SECRET
  // absent — l'ancien `if (cronSecret && ...)` ouvrait l'endpoint à tous
  // les visiteurs si l'env var n'était pas définie (spam campagnes).
  const unauthorized = verifyCronSecret(req);
  if (unauthorized) return unauthorized;

  // V5 §F-S3 — lease pour éviter la double-exécution en multi-region
  // (double-envoi = spam campagnes, tolérance zéro).
  let leased = false;
  let outcome = {
    success: true as const,
    triggeredCampaignsCount: 0,
    sentRecipientsCount: 0,
    processedAt: new Date().toISOString(),
  };
  await withLease(redis ?? undefined, 'email-campaigns', 300_000, async () => {
    leased = true;
    outcome = await runEmailCampaigns();
  });
  return NextResponse.json({ ...outcome, leased });
}

async function runEmailCampaigns() {
  const now = new Date();
  let triggeredCampaignsCount = 0;
  let sentRecipientsCount = 0;

  // 1. Détection des campagnes SCHEDULED dont l'heure est arrivée
  const scheduledCampaigns = await prisma.emailCampaign.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledAt: { lte: now },
    },
    take: 10,
  });

  for (const camp of scheduledCampaigns) {
    // Si des destinataires ne sont pas encore créés, on les sélectionne
    const existingRecipientsCount = await prisma.emailCampaignRecipient.count({
      where: { campaignId: camp.id },
    });

    if (existingRecipientsCount === 0) {
      const contacts = await prisma.contact.findMany({
        where: {
          organizationId: camp.organizationId,
          email: { not: null },
        },
        select: { id: true, email: true },
        take: 1000,
      });

      if (contacts.length > 0) {
        await prisma.emailCampaignRecipient.createMany({
          data: contacts.map((c) => ({
            campaignId: camp.id,
            contactId: c.id,
            email: (c.email as string).trim().toLowerCase(),
            status: 'QUEUED' as const,
          })),
          skipDuplicates: true,
        });
      }
    }

    await prisma.emailCampaign.update({
      where: { id: camp.id },
      data: { status: 'SENDING', sentAt: now },
    });

    triggeredCampaignsCount++;
  }

  // 2. Traitement d'un lot de destinataires en file d'attente (QUEUED) pour les campagnes SENDING / BATCH_DRIP
  const queuedRecipients = await prisma.emailCampaignRecipient.findMany({
    where: {
      status: 'QUEUED',
      campaign: {
        status: { in: ['SENDING', 'SCHEDULED'] },
      },
    },
    include: {
      campaign: true,
      contact: true,
    },
    take: 50,
  });

  for (const item of queuedRecipients) {
    try {
      const customValues: Record<string, string> = {
        'contact.first_name': item.contact?.firstName || '',
        'contact.last_name': item.contact?.lastName || '',
        'contact.name':
          `${item.contact?.firstName || ''} ${item.contact?.lastName || ''}`.trim() || item.email,
        'contact.email': item.email,
        unsubscribe_link: `https://syncrolum.com/unsubscribe?e=${encodeURIComponent(item.email)}&org=${item.campaign.organizationId}`,
      };

      let personalizedHtml = item.campaign.htmlContent;
      for (const [k, v] of Object.entries(customValues)) {
        personalizedHtml = personalizedHtml.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'gi'), v);
      }

      const res = await smartSendEmailWithFailover({
        organizationId: item.campaign.organizationId,
        contactId: item.contactId ?? undefined,
        from: `"${item.campaign.fromName}" <${item.campaign.fromEmail}>`,
        to: item.email,
        subject: item.campaign.subject,
        html: personalizedHtml,
        trackOpens: true,
        trackClicks: true,
      });

      await prisma.emailCampaignRecipient.update({
        where: { id: item.id },
        data: {
          status:
            res.status === 'SENT'
              ? 'DELIVERED'
              : res.status === 'SUPPRESSED'
                ? 'UNSUBSCRIBED'
                : 'FAILED',
          errorMessage: res.errorMessage ?? null,
        },
      });

      sentRecipientsCount++;
    } catch {
      await prisma.emailCampaignRecipient.update({
        where: { id: item.id },
        data: { status: 'FAILED', errorMessage: 'Erreur inattendue lors de l’envoi cron' },
      });
    }
  }

  // 3. Clôture des campagnes dont tous les destinataires ont été traités
  const activeCampaigns = await prisma.emailCampaign.findMany({
    where: { status: 'SENDING' },
    select: { id: true },
  });

  for (const c of activeCampaigns) {
    const remainingQueued = await prisma.emailCampaignRecipient.count({
      where: { campaignId: c.id, status: 'QUEUED' },
    });
    if (remainingQueued === 0) {
      await prisma.emailCampaign.update({
        where: { id: c.id },
        data: { status: 'SENT' },
      });
    }
  }

  return {
    success: true as const,
    triggeredCampaignsCount,
    sentRecipientsCount,
    processedAt: now.toISOString(),
  };
}
