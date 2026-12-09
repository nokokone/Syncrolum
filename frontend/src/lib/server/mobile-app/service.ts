import 'server-only';

import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { createMailer } from '@/lib/server/email';
import { createLogger } from '@/lib/server/logger';

const log = createLogger();

export interface UpdateAgencyMobileConfigInput {
  showDownloadLinkToClients?: boolean | undefined;
  appType?: 'CUSTOM_BRAND' | 'GENERIC' | 'PLATFORM' | undefined;
  customIosUrl?: string | null | undefined;
  customAndroidUrl?: string | null | undefined;
}

// menuOrder / storeProfile are stored as `Json?` in Prisma: use Prisma's own
// JSON-value type so the shape stays agnostic to how the caller composes the
// blob. The route handler validates the exact shape with zod before it gets
// here — the service is the dumb persistence layer.
export interface UpdateWhiteLabelDraftInput {
  appName?: string | undefined;
  primaryColor?: string | undefined;
  iconLightUrl?: string | null | undefined;
  iconDarkUrl?: string | null | undefined;
  splashScreenUrl?: string | null | undefined;
  menuOrder?: Prisma.InputJsonValue | undefined;
  selectedPlan?: 'MONTHLY' | 'QUARTERLY' | undefined;
  paymentStatus?: 'PENDING' | 'PAID' | undefined;
  paymentProvider?: 'STRIPE' | 'SASPAY' | undefined;
  storeProfile?: Prisma.InputJsonValue | undefined;
  currentStep?: number | undefined;
  submit?: boolean | undefined;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. AGENCY MOBILE APP CONFIG & BUILDER
// ─────────────────────────────────────────────────────────────────────────────

export async function getAgencyMobileAppConfig(agencyId: string) {
  let config = await prisma.agencyMobileAppConfig.findUnique({
    where: { agencyId },
  });

  if (!config) {
    config = await prisma.agencyMobileAppConfig.create({
      data: {
        agencyId,
        showDownloadLinkToClients: true,
        appType: 'GENERIC',
        builderStatus: 'NOT_STARTED',
        builderCurrentStep: 1,
      },
    });
  }

  const draft = await prisma.whiteLabelAppDraft.findUnique({
    where: { agencyId },
  });

  return { config, draft };
}

export async function updateAgencyMobileAppConfig(
  agencyId: string,
  input: UpdateAgencyMobileConfigInput,
) {
  // Ensure config exists
  await getAgencyMobileAppConfig(agencyId);

  const updateData: Prisma.AgencyMobileAppConfigUpdateInput = {};
  if (input.showDownloadLinkToClients !== undefined) {
    updateData.showDownloadLinkToClients = input.showDownloadLinkToClients;
  }
  if (input.appType !== undefined) {
    updateData.appType = input.appType;
  }
  if (input.customIosUrl !== undefined) {
    updateData.customIosUrl = input.customIosUrl?.trim() || null;
  }
  if (input.customAndroidUrl !== undefined) {
    updateData.customAndroidUrl = input.customAndroidUrl?.trim() || null;
  }

  const updated = await prisma.agencyMobileAppConfig.update({
    where: { agencyId },
    data: updateData,
  });

  const draft = await prisma.whiteLabelAppDraft.findUnique({
    where: { agencyId },
  });

  return { config: updated, draft };
}

export async function getWhiteLabelAppDraft(agencyId: string) {
  let draft = await prisma.whiteLabelAppDraft.findUnique({
    where: { agencyId },
  });

  if (!draft) {
    draft = await prisma.whiteLabelAppDraft.create({
      data: {
        agencyId,
        appName: 'Mon Application',
        primaryColor: '#0D9488',
        selectedPlan: 'QUARTERLY',
        paymentStatus: 'PENDING',
        menuOrder: [
          { id: 'conversations', label: 'Conversations', enabled: true },
          { id: 'contacts', label: 'Contacts', enabled: true },
          { id: 'opportunities', label: 'Opportunités', enabled: true },
          { id: 'calendars', label: 'Rendez-vous', enabled: true },
          { id: 'reputation', label: 'Avis & Réputation', enabled: true },
          { id: 'invoices', label: 'Factures', enabled: true },
        ],
        storeProfile: {
          shortDescription: 'Gérez votre activité et vos clients partout avec vous.',
          fullDescription:
            'Application mobile CRM tout-en-un avec messagerie centralisée, suivi des opportunités et gestion de calendrier.',
          supportEmail: 'support@syncrolum.com',
          privacyPolicyUrl: 'https://syncrolum.com/privacy',
          appleDeveloperId: '',
          googlePlayDeveloperId: '',
        },
      },
    });
  }

  return draft;
}

export async function updateWhiteLabelAppDraft(
  agencyId: string,
  input: UpdateWhiteLabelDraftInput,
) {
  // Ensure draft and config exist
  await getWhiteLabelAppDraft(agencyId);
  await getAgencyMobileAppConfig(agencyId);

  const draftData: Prisma.WhiteLabelAppDraftUpdateInput = {};
  if (input.appName !== undefined) draftData.appName = input.appName.trim();
  if (input.primaryColor !== undefined) draftData.primaryColor = input.primaryColor.trim();
  if (input.iconLightUrl !== undefined) draftData.iconLightUrl = input.iconLightUrl?.trim() || null;
  if (input.iconDarkUrl !== undefined) draftData.iconDarkUrl = input.iconDarkUrl?.trim() || null;
  if (input.splashScreenUrl !== undefined)
    draftData.splashScreenUrl = input.splashScreenUrl?.trim() || null;
  if (input.menuOrder !== undefined) draftData.menuOrder = input.menuOrder;
  if (input.selectedPlan !== undefined) draftData.selectedPlan = input.selectedPlan;
  if (input.paymentStatus !== undefined) draftData.paymentStatus = input.paymentStatus;
  if (input.paymentProvider !== undefined) draftData.paymentProvider = input.paymentProvider;
  if (input.storeProfile !== undefined) draftData.storeProfile = input.storeProfile;

  if (input.submit) {
    draftData.submittedAt = new Date();
  }

  const updatedDraft = await prisma.whiteLabelAppDraft.update({
    where: { agencyId },
    data: draftData,
  });

  // Update builder status on AgencyMobileAppConfig
  const configUpdate: Prisma.AgencyMobileAppConfigUpdateInput = {};
  if (input.currentStep !== undefined) {
    configUpdate.builderCurrentStep = input.currentStep;
  }
  if (input.submit) {
    configUpdate.builderStatus = 'SUBMITTED';
  } else {
    // If touched, mark IN_PROGRESS if was NOT_STARTED
    const currentConfig = await prisma.agencyMobileAppConfig.findUnique({
      where: { agencyId },
      select: { builderStatus: true },
    });
    if (currentConfig?.builderStatus === 'NOT_STARTED') {
      configUpdate.builderStatus = 'IN_PROGRESS';
    }
  }

  const updatedConfig = await prisma.agencyMobileAppConfig.update({
    where: { agencyId },
    data: configUpdate,
  });

  return { draft: updatedDraft, config: updatedConfig };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. SUB-ACCOUNT MOBILE APP ACCESS & INVITATIONS
// ─────────────────────────────────────────────────────────────────────────────

export const DEFAULT_MOBILE_URLS = {
  GENERIC: {
    name: 'LeadConnector',
    ios: 'https://apps.apple.com/app/leadconnector/id1538268991',
    android: 'https://play.google.com/store/apps/details?id=com.leadconnector',
  },
  PLATFORM: {
    name: 'Syncrolum Mobile',
    ios: 'https://apps.apple.com/app/syncrolum/id6470000000',
    android: 'https://play.google.com/store/apps/details?id=com.syncrolum.app',
  },
};

export async function getSubAccountMobileAppInfo(organizationId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      kind: true,
      agencyId: true,
      parentOrganizationId: true,
      agency: {
        select: {
          id: true,
          name: true,
          mobileAppConfig: true,
          whiteLabelDraft: true,
        },
      },
      parentOrganization: {
        select: {
          id: true,
          agencyId: true,
          agency: {
            select: {
              id: true,
              name: true,
              mobileAppConfig: true,
              whiteLabelDraft: true,
            },
          },
        },
      },
    },
  });

  if (!org) {
    throw new Error('Organisation introuvable');
  }

  // Resolve Agency config
  const agencyData = org.agency || org.parentOrganization?.agency || null;
  const config = agencyData?.mobileAppConfig || null;
  const draft = agencyData?.whiteLabelDraft || null;

  const showDownloadLink = config?.showDownloadLinkToClients ?? true;
  const appType = config?.appType || 'GENERIC';

  let appName = DEFAULT_MOBILE_URLS.GENERIC.name;
  let iosUrl = DEFAULT_MOBILE_URLS.GENERIC.ios;
  let androidUrl = DEFAULT_MOBILE_URLS.GENERIC.android;
  let primaryColor = '#0D9488';
  let iconUrl: string | null = null;

  if (appType === 'CUSTOM_BRAND') {
    appName = draft?.appName || agencyData?.name || 'Votre Marque';
    iosUrl = config?.customIosUrl || DEFAULT_MOBILE_URLS.GENERIC.ios;
    androidUrl = config?.customAndroidUrl || DEFAULT_MOBILE_URLS.GENERIC.android;
    primaryColor = draft?.primaryColor || '#0D9488';
    iconUrl = draft?.iconLightUrl || null;
  } else if (appType === 'PLATFORM') {
    appName = DEFAULT_MOBILE_URLS.PLATFORM.name;
    iosUrl = DEFAULT_MOBILE_URLS.PLATFORM.ios;
    androidUrl = DEFAULT_MOBILE_URLS.PLATFORM.android;
    primaryColor = '#0D9488';
  }

  // SubAccount settings
  let settings = await prisma.subAccountMobileSettings.findUnique({
    where: { organizationId },
  });
  if (!settings) {
    settings = await prisma.subAccountMobileSettings.create({
      data: {
        organizationId,
        autoInviteNewUsers: false,
      },
    });
  }

  // Members list
  const members = await prisma.organizationMember.findMany({
    where: { organizationId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  });

  // Invitations history
  const invitations = await prisma.mobileAppInvitation.findMany({
    where: { organizationId },
    orderBy: { sentAt: 'desc' },
  });

  return {
    showDownloadLink,
    appType,
    appName,
    iosUrl,
    androidUrl,
    primaryColor,
    iconUrl,
    autoInviteNewUsers: settings.autoInviteNewUsers,
    members: members.map((m) => ({
      memberId: m.id,
      userId: m.userId,
      name: m.user?.name || m.user?.email || 'Membre',
      email: m.user?.email || '',
      phone: m.phone || null,
      role: m.role,
    })),
    invitations,
  };
}

export async function updateSubAccountMobileSettings(
  organizationId: string,
  autoInviteNewUsers: boolean,
) {
  return prisma.subAccountMobileSettings.upsert({
    where: { organizationId },
    create: {
      organizationId,
      autoInviteNewUsers,
    },
    update: {
      autoInviteNewUsers,
    },
  });
}

export async function sendMobileAppInvitations(organizationId: string, memberIds: string[]) {
  if (!memberIds || memberIds.length === 0) {
    throw new Error('Veuillez sélectionner au moins un membre de l’équipe.');
  }

  // Verify membership in this organization
  const members = await prisma.organizationMember.findMany({
    where: {
      organizationId,
      id: { in: memberIds },
    },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (members.length === 0) {
    throw new Error('Aucun membre valide sélectionné.');
  }

  // Resolve brand and URLs
  const mobileInfo = await getSubAccountMobileAppInfo(organizationId);

  const createdInvitations = [];
  const resendKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM || 'Syncrolum <noreply@syncrolum.com>';

  for (const m of members) {
    if (!m.user?.email) continue;

    // Create invitation record
    const inv = await prisma.mobileAppInvitation.create({
      data: {
        organizationId,
        memberId: m.id,
        email: m.user.email,
        phone: m.phone || null,
        appTypeUsed: mobileInfo.appType,
        status: 'SENT',
      },
    });

    createdInvitations.push(inv);

    // Send email via mailer if configured
    const recipientName = m.user.name || 'Bonjour';
    const emailSubject = `Téléchargez l'application mobile ${mobileInfo.appName}`;
    const emailHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #0f766e; margin: 0; font-size: 22px; font-weight: 700;">${mobileInfo.appName}</h2>
        </div>
        <p style="font-size: 15px; color: #334155; line-height: 24px;">
          Bonjour <strong>${recipientName}</strong>,
        </p>
        <p style="font-size: 14px; color: #475569; line-height: 22px;">
          Vous avez été invité(e) à télécharger l'application mobile <strong>${mobileInfo.appName}</strong> pour gérer vos conversations, contacts et rendez-vous en déplacement.
        </p>
        <div style="margin: 28px 0; text-align: center; display: flex; gap: 12px; justify-content: center;">
          <a href="${mobileInfo.iosUrl}" target="_blank" style="display: inline-block; background-color: #0f766e; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-size: 13px; font-weight: 600;">
            Télécharger sur l'App Store (iOS)
          </a>
          <a href="${mobileInfo.androidUrl}" target="_blank" style="display: inline-block; background-color: #0f766e; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-size: 13px; font-weight: 600;">
            Télécharger sur Google Play (Android)
          </a>
        </div>
        <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 32px; border-top: 1px solid #f1f5f9; pt: 16px;">
          Cet email a été envoyé automatiquement par votre espace de travail.
        </p>
      </div>
    `;

    if (resendKey) {
      try {
        const mailer = createMailer({ RESEND_API_KEY: resendKey, EMAIL_FROM: emailFrom });
        await mailer.send({
          to: m.user.email,
          subject: emailSubject,
          html: emailHtml,
        });
      } catch (err) {
        log.warn('mobile-app.invite.email_failed', {
          recipient: m.user.email,
          err: err instanceof Error ? err.message : String(err),
        });
      }
    } else {
      log.info('mobile-app.invite.email_simulated', {
        recipient: m.user.email,
        subject: emailSubject,
      });
    }
  }

  return {
    success: true,
    sentCount: createdInvitations.length,
    invitations: createdInvitations,
  };
}
