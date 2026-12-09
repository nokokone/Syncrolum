export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { smartSendEmailWithFailover } from '@/lib/syncrolum/email/smart-failover-router';
import { enforceOrgRateLimit } from '@/lib/server/middleware/rate-limit-by-orgid';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    // V5 §F-S6 — per-org 'email' bucket pour borner le trigger de campagne.
    // Un token API volé qui déclencherait 1000 campagnes/min = bombe facture.
    const limited = await enforceOrgRateLimit(auth.organizationId, 'email');
    if (limited) return limited;

    const { id } = await params;
    const campaign = await prisma.emailCampaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!campaign) return jsonError('NOT_FOUND', 404);

    // Si planifié, on met le statut à SCHEDULED
    if (
      campaign.deliveryMode === 'SCHEDULE' &&
      campaign.scheduledAt &&
      campaign.scheduledAt > new Date()
    ) {
      await prisma.emailCampaign.update({
        where: { id },
        data: { status: 'SCHEDULED' },
      });
      return NextResponse.json({
        success: true,
        status: 'SCHEDULED',
        message: 'Campagne planifiée avec succès.',
      });
    }

    // Récupération de l'audience
    // Pour l'instant, on sélectionne les contacts de l'organisation ayant un email valide
    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: auth.organizationId,
        email: { not: null },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
      take: 500,
    });

    if (contacts.length === 0) {
      return NextResponse.json(
        {
          error: 'NO_RECIPIENTS',
          message: 'Aucun contact avec une adresse email valide trouvé dans votre audience.',
        },
        { status: 400 },
      );
    }

    // Mise à jour de la campagne en cours d'envoi
    await prisma.emailCampaign.update({
      where: { id },
      data: { status: 'SENDING', sentAt: new Date() },
    });

    // Création des destinataires en base
    const recipientRows = contacts.map((c) => ({
      campaignId: id,
      contactId: c.id,
      email: (c.email as string).trim().toLowerCase(),
      status: 'QUEUED' as const,
    }));

    await prisma.emailCampaignRecipient.createMany({
      data: recipientRows,
      skipDuplicates: true,
    });

    // Envoi asynchrone des premiers emails (Mode SEND_NOW)
    // Envoi par lots de 10 pour ne pas saturer
    void (async () => {
      try {
        const queue = await prisma.emailCampaignRecipient.findMany({
          where: { campaignId: id, status: 'QUEUED' },
          include: { contact: true },
          take: 100,
        });

        for (const recipient of queue) {
          const customValues: Record<string, string> = {
            'contact.first_name': recipient.contact?.firstName || '',
            'contact.last_name': recipient.contact?.lastName || '',
            'contact.name':
              `${recipient.contact?.firstName || ''} ${recipient.contact?.lastName || ''}`.trim() ||
              recipient.email,
            'contact.email': recipient.email,
            unsubscribe_link: `https://syncrolum.com/unsubscribe?e=${encodeURIComponent(recipient.email)}&org=${auth.organizationId}`,
          };

          let personalizedHtml = campaign.htmlContent;
          for (const [k, v] of Object.entries(customValues)) {
            personalizedHtml = personalizedHtml.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'gi'), v);
          }

          const res = await smartSendEmailWithFailover({
            organizationId: auth.organizationId,
            contactId: recipient.contactId ?? undefined,
            from: `"${campaign.fromName}" <${campaign.fromEmail}>`,
            to: recipient.email,
            subject: campaign.subject,
            html: personalizedHtml,
            trackOpens: true,
            trackClicks: true,
          });

          await prisma.emailCampaignRecipient.update({
            where: { id: recipient.id },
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
        }

        await prisma.emailCampaign.update({
          where: { id },
          data: { status: 'SENT' },
        });
      } catch {
        /* ignore async errors */
      }
    })();

    return NextResponse.json({
      success: true,
      status: 'SENDING',
      recipientsCount: contacts.length,
      message: `Envoi démarré pour ${contacts.length} contacts.`,
    });
  });
}
