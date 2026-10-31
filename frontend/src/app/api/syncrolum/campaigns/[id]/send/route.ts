// POST /api/syncrolum/campaigns/[id]/send - send an EMAIL campaign now.
//
// Pipeline:
//   1. Load the campaign; refuse unless status is DRAFT or SCHEDULED.
//   2. Resolve the recipient set:
//      - Base filter is channel-forced (email non-null for EMAIL, phone
//        non-null for SMS). On top of that, Campaign.segment JSON is read
//        via buildSegmentWhere(): tags/stage/hasPhone/hasEmail/createdAfter.
//   3. Insert one EmailJob row per recipient. The existing email-queue-drain
//      cron picks these up and ships them via Resend (configured per env).
//   4. Flip the Campaign to status=SENT and stamp sentAt in the same tx.
//   5. Return a count so the UI can toast "Sent to N recipients".
//
// Idempotency: a second POST to a SENT campaign returns 409 ALREADY_SENT.
// Rate limiting is implicit (DRAFT -> SENT is a one-way transition).
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { sendSmsBatchForOrg } from '@/lib/syncrolum/sms/batch';
import { buildSegmentWhere } from '@/lib/syncrolum/campaigns/segment';

const SENDABLE_STATUSES = new Set(['DRAFT', 'SCHEDULED', 'PAUSED']);

// Build a minimal email envelope from the campaign body. If subject/content
// are missing we refuse with VALIDATION_FAILED - sending a blank email is
// never what the user meant.
function wrapHtml(body: string, orgName: string): string {
  return `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;">${body}
<hr style="margin:40px 0 16px;border:none;border-top:1px solid #e2e8f0;">
<p style="font-size:11px;color:#94a3b8;">Envoyé par ${orgName} via Syncrolum.</p>
</body></html>`;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!campaign) return jsonError('NOT_FOUND', 404);
    if (campaign.channel !== 'EMAIL' && campaign.channel !== 'SMS') {
      return jsonError('CHANNEL_NOT_SUPPORTED', 400);
    }
    if (campaign.status === 'SENT' || campaign.status === 'SENDING') {
      return jsonError('ALREADY_SENT', 409);
    }
    if (!SENDABLE_STATUSES.has(campaign.status)) {
      return jsonError('BAD_STATUS', 400);
    }
    if (!campaign.content) {
      return jsonError('MISSING_CONTENT', 400);
    }
    if (campaign.channel === 'EMAIL' && !campaign.subject) {
      return jsonError('MISSING_SUBJECT_OR_CONTENT', 400);
    }

    const segmentWhere = buildSegmentWhere(campaign.segment);

    // SMS branch: route all recipients through the per-country SMS dispatcher.
    if (campaign.channel === 'SMS') {
      const smsRecipients = await prisma.contact.findMany({
        where: {
          AND: [{ organizationId: auth.organizationId }, { phone: { not: null } }, segmentWhere],
        },
        select: { id: true, phone: true, firstName: true, lastName: true },
      });
      if (smsRecipients.length === 0) return jsonError('NO_RECIPIENTS', 400);

      // Flip to SENDING first so a concurrent POST sees ALREADY_SENT.
      const sending = await prisma.campaign.update({
        where: { id },
        data: { status: 'SENDING' },
      });
      if (sending.status !== 'SENDING') {
        return jsonError('BAD_STATUS', 409);
      }

      const counters = await sendSmsBatchForOrg({
        organizationId: auth.organizationId,
        body: campaign.content,
        recipients: smsRecipients
          .filter((r): r is typeof r & { phone: string } => !!r.phone)
          .map((r) => ({
            to: r.phone,
            vars: {
              first_name: r.firstName ?? '',
              last_name: r.lastName ?? '',
              full_name: [r.firstName, r.lastName].filter(Boolean).join(' '),
            },
          })),
      });

      const result = await prisma.campaign.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date() },
      });

      log.info('campaign sms sent', {
        campaignId: id,
        recipients: smsRecipients.length,
        ...counters,
      });

      return NextResponse.json({
        ok: true,
        campaign: result,
        recipientCount: smsRecipients.length,
        counters,
      });
    }

    // Email branch — same segmentation path as SMS.
    const recipients = await prisma.contact.findMany({
      where: {
        AND: [{ organizationId: auth.organizationId }, { email: { not: null } }, segmentWhere],
      },
      select: { id: true, email: true },
    });
    if (recipients.length === 0) {
      return jsonError('NO_RECIPIENTS', 400);
    }

    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { name: true },
    });
    const orgName = org?.name ?? 'Syncrolum';
    const html = wrapHtml(campaign.content, orgName);

    // Insert all EmailJobs + flip the campaign in a single tx so a partial
    // failure never leaves rows orphaned from a SENT campaign.
    const result = await prisma.$transaction(async (tx) => {
      await tx.emailJob.createMany({
        data: recipients
          .filter((r): r is { id: string; email: string } => r.email !== null)
          .map((r) => ({
            to: r.email,
            subject: campaign.subject ?? '(sans objet)',
            html,
            status: 'PENDING' as const,
          })),
      });
      const updated = await tx.campaign.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date() },
      });
      return updated;
    });

    log.info('campaign sent', {
      campaignId: id,
      recipients: recipients.length,
    });

    return NextResponse.json({
      ok: true,
      campaign: result,
      recipientCount: recipients.length,
    });
  });
}
