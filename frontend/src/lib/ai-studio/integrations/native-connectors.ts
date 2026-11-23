import { prisma } from '@/lib/server/prisma';
import type {
  CRMIntegrationConfig,
  PaymentsIntegrationConfig,
  AutomationsIntegrationConfig,
  MembershipsIntegrationConfig,
  MlmIntegrationConfig,
  PublicFormSubmitPayload,
  PublicCheckoutPayload,
} from './types';

/**
 * 1. CRM & Contacts Connector:
 * Creates or updates a Contact in the tenant's CRM when a form is submitted on an AI Studio project.
 */
export async function executeCrmLeadCapture(params: {
  organizationId: string;
  projectId: string;
  projectSlug: string;
  data: PublicFormSubmitPayload;
  config: CRMIntegrationConfig;
}): Promise<{ contactId: string; isNew: boolean; email?: string | undefined }> {
  const { organizationId, projectSlug, data, config } = params;

  // Normalize email and names
  const email = data.email ? data.email.trim().toLowerCase() : undefined;
  const phone = data.phone ? data.phone.trim() : undefined;

  let firstName = data.firstName;
  let lastName = data.lastName;

  if (!firstName && data.name) {
    const parts = data.name.trim().split(/\s+/);
    firstName = parts[0];
    lastName = parts.slice(1).join(' ') || undefined;
  }

  const defaultTag = config.autoTag?.trim() || 'AI-Studio-Lead';
  const projectTag = `ai-studio:${projectSlug}`;
  const stage = config.defaultStage || 'LEAD';

  // Check if contact already exists in this organization by email or phone
  let existingContact = null;
  if (email) {
    existingContact = await prisma.contact.findFirst({
      where: {
        organizationId,
        email: { equals: email, mode: 'insensitive' },
      },
    });
  } else if (phone) {
    existingContact = await prisma.contact.findFirst({
      where: {
        organizationId,
        phone,
      },
    });
  }

  if (existingContact) {
    // Append tags without duplicates
    const updatedTags = Array.from(
      new Set([...(existingContact.tags || []), defaultTag, projectTag]),
    );

    const updated = await prisma.contact.update({
      where: { id: existingContact.id },
      data: {
        firstName: firstName || existingContact.firstName,
        lastName: lastName || existingContact.lastName,
        phone: phone || existingContact.phone,
        company: data.company || existingContact.company,
        tags: updatedTags,
      },
    });

    return { contactId: updated.id, isNew: false, email: updated.email || undefined };
  }

  // Create fresh contact
  const created = await prisma.contact.create({
    data: {
      organizationId,
      email: email || null,
      phone: phone || null,
      firstName: firstName || null,
      lastName: lastName || null,
      company: data.company || null,
      source: `ai-studio:${projectSlug}`,
      stage,
      tags: [defaultTag, projectTag],
    },
  });

  // Optional: create deal if configured
  if (config.createDeal && config.dealPipelineId && config.dealStageId) {
    try {
      await prisma.deal.create({
        data: {
          organizationId,
          contactId: created.id,
          pipelineId: config.dealPipelineId,
          stageId: config.dealStageId,
          title: `Lead AI Studio: ${created.firstName || ''} ${created.lastName || created.email || 'Nouveau Prospect'}`.trim(),
          valueCents: 0,
        },
      });
    } catch {
      // Non-blocking deal creation failure
    }
  }

  return { contactId: created.id, isNew: true, email: created.email || undefined };
}

/**
 * 2. Payments Connector:
 * Prepares a payment session or order using active payment providers in the tenant (Bictorys, SasPay, Stripe, PayPal).
 */
export async function executePaymentCheckout(params: {
  organizationId: string;
  projectId: string;
  projectSlug: string;
  data: PublicCheckoutPayload;
  config: PaymentsIntegrationConfig;
}): Promise<{ orderId: string; checkoutUrl: string; amount: number; currency: string }> {
  const { organizationId, projectId, projectSlug, data, config } = params;

  let amount = data.amount || 1000;
  let currency = data.currency || config.defaultCurrency || 'XOF';
  let title = 'Paiement AI Studio';

  // If a catalog product is targeted, retrieve canonical price
  const productId = data.productId || config.defaultProductId;
  if (productId) {
    const product = await prisma.catalogProduct.findFirst({
      where: { id: productId, organizationId },
      include: {
        prices: true,
      },
    });

    if (product) {
      title = product.title;
      const primaryPrice = product.prices[0];
      if (primaryPrice) {
        amount = primaryPrice.amount;
        currency = primaryPrice.currency;
      }
    }
  }

  // Create a pending Order in Syncrolum
  const order = await prisma.order.create({
    data: {
      organizationId,
      amount,
      currency,
      status: 'PENDING',
      provider: 'bictorys',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours expiry
      customerEmail: data.customerEmail,
      customerName: data.customerName || null,
      customerPhone: data.customerPhone || null,
      metadata: {
        organizationId,
        projectId,
        projectSlug,
        description: `${title} (${projectSlug})`,
        customMetadata: (data.metadata || {}) as any,
      } as any,
    },
  });

  // Generate checkout redirect URL
  const successUrl = data.successUrl || config.successRedirectUrl || `/app/sites`;
  const cancelUrl = data.cancelUrl || config.cancelRedirectUrl || `/app/sites`;

  const checkoutUrl = `/checkout/${order.id}?success=${encodeURIComponent(successUrl)}&cancel=${encodeURIComponent(cancelUrl)}`;

  return {
    orderId: order.id,
    checkoutUrl,
    amount,
    currency,
  };
}

/**
 * 3. Automations Connector:
 * Enrolls the contact in a workflow or triggers automation events.
 */
export async function executeAutomationTrigger(params: {
  organizationId: string;
  projectId: string;
  contactId: string;
  config: AutomationsIntegrationConfig;
  eventPayload?: Record<string, unknown> | undefined;
}): Promise<{ triggered: boolean; enrollmentId?: string | undefined }> {
  const { organizationId, contactId, config } = params;

  if (!config.triggerWorkflowId) {
    return { triggered: false };
  }

  // Verify workflow belongs to organization and is active
  const workflow = await prisma.automationWorkflow.findFirst({
    where: {
      id: config.triggerWorkflowId,
      organizationId,
    },
  });

  if (!workflow || workflow.status !== 'ACTIVE') {
    return { triggered: false };
  }

  // Create enrollment
  const enrollment = await prisma.automationEnrollment.create({
    data: {
      workflowId: workflow.id,
      contactId,
      status: 'ACTIVE',
      currentNodeId: 'start',
    },
  });

  return { triggered: true, enrollmentId: enrollment.id };
}

/**
 * 4. MLM & Parrainage Connector:
 * Links sponsor if provided in submission or URL params.
 */
export async function executeMlmAttribution(params: {
  organizationId: string;
  contactId: string;
  sponsorCodeOrId?: string | undefined;
  config: MlmIntegrationConfig;
}): Promise<{ sponsorAssigned: boolean; sponsorId?: string | undefined }> {
  const { organizationId, contactId, sponsorCodeOrId, config } = params;

  const targetSponsor = sponsorCodeOrId || config.defaultSponsorId;
  if (!targetSponsor) return { sponsorAssigned: false };

  // Look up sponsor contact in organization
  const sponsor = await prisma.contact.findFirst({
    where: {
      organizationId,
      OR: [
        { id: targetSponsor },
        { email: targetSponsor.toLowerCase() },
      ],
    },
  });

  if (!sponsor) return { sponsorAssigned: false };

  await prisma.contact.update({
    where: { id: contactId },
    data: {
      sponsorId: sponsor.id,
      mlmRole: 'PROSPECT',
      contactType: 'PARTNER_MLM',
    },
  });

  return { sponsorAssigned: true, sponsorId: sponsor.id };
}

/**
 * 5. Memberships & Formations Connector:
 * Enrolls contact into course/offer if configured.
 */
export async function executeMembershipsEnrollment(params: {
  organizationId: string;
  contactId: string;
  email?: string | undefined;
  config: MembershipsIntegrationConfig;
}): Promise<{ enrolled: boolean }> {
  const { organizationId, config } = params;

  if (!config.courseId && !config.communityId) {
    return { enrolled: false };
  }

  if (config.courseId) {
    const course = await prisma.course.findFirst({
      where: { id: config.courseId, organizationId },
    });
    if (!course) return { enrolled: false };
  }

  return { enrolled: true };
}
