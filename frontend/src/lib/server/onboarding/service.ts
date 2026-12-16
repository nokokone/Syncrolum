import 'server-only';

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { planFromSignupChoice, toDbPlan } from '@/lib/plans/entitlements';
import {
  createAccessToken,
  createRefreshToken,
  setAuthCookies,
  setCsrfCookie,
} from '@/lib/server/auth';
import { createMailer } from '@/lib/server/email';
import { createLogger } from '@/lib/server/logger';

const log = createLogger();

/**
 * Pulls `key` from a loose `Record<string, unknown>` as a trimmed string, or
 * returns undefined when absent / not a string. The onboarding flow lets the
 * caller send any JSON — we only trust values whose shape we can prove here.
 */
function pickString(data: Record<string, unknown>, key: string): string | undefined {
  const v = data[key];
  return typeof v === 'string' ? v : undefined;
}

export function generateSlug(text: string): string {
  const clean = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const randomSuffix = Math.random().toString(36).substring(2, 6);
  return `${clean || 'compte'}-${randomSuffix}`;
}

export interface SignupInput {
  companyName: string;
  fullName: string;
  email: string;
  phone?: string | undefined;
  plan: 'STARTER' | 'UNLIMITED' | 'PRO';
  paymentMethod?: 'STRIPE' | 'SASPAY' | 'MOBILE_MONEY' | 'TRIAL' | undefined;
  acceptedTerms: boolean;
}

const ACCOUNT_EXISTS_MESSAGE = 'Un compte avec cet email existe déjà. Veuillez vous connecter.';

export async function processSignup(data: SignupInput) {
  const email = data.email.trim().toLowerCase();
  // Sécurité : cette route est publique et ouvre une session. Elle ne doit
  // donc JAMAIS le faire pour un compte qui existe déjà, quel que soit son
  // état d'onboarding : sinon il suffirait de connaître l'e-mail de
  // quelqu'un pour se connecter à son compte. Un compte existant passe par
  // la connexion (ou « mot de passe oublié »), qui prouve la possession.
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new Error(ACCOUNT_EXISTS_MESSAGE);
  }

  let user;
  try {
    user = await prisma.user.create({
      data: {
        email,
        name: data.fullName.trim(),
        role: 'USER',
        status: 'ACTIVE',
        onboardingCompleted: false,
        onboardingStep: 1,
      },
      include: { onboardingProfile: true },
    });
  } catch (err) {
    // Deux inscriptions simultanées avec le même e-mail : la contrainte
    // d'unicité refuse la seconde. Même réponse que ci-dessus, sans session.
    if ((err as { code?: unknown } | null)?.code === 'P2002') {
      throw new Error(ACCOUNT_EXISTS_MESSAGE);
    }
    throw err;
  }

  const profile = await prisma.onboardingProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      companyName: data.companyName.trim(),
      fullName: data.fullName.trim(),
      phone: data.phone?.trim() || null,
      selectedPlan: data.plan || 'STARTER',
    },
    update: {
      companyName: data.companyName.trim(),
      fullName: data.fullName.trim(),
      phone: data.phone?.trim() || null,
      selectedPlan: data.plan || 'STARTER',
    },
  });

  // Mint auth session tokens
  const accessToken = await createAccessToken({
    sub: user.id,
    email: user.email,
    tokenVersion: user.tokenVersion,
  });
  const refreshToken = await createRefreshToken(user.id, user.tokenVersion);
  await setAuthCookies(accessToken, refreshToken);
  const csrfToken = await setCsrfCookie();

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      step: user.onboardingStep,
    },
    profile,
    csrfToken,
    redirectUrl: '/fr/onboarding',
  };
}

export async function getOnboardingState(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      emailVerifiedAt: true,
      onboardingCompleted: true,
      onboardingStep: true,
      onboardingProfile: true,
    },
  });

  if (!user) {
    throw new Error('Utilisateur introuvable');
  }

  let isCompleted = user.onboardingCompleted;
  if (!isCompleted) {
    const existingOrg = await prisma.organization.findFirst({
      where: { ownerId: user.id },
    });
    if (existingOrg) {
      isCompleted = true;
      await prisma.user
        .update({
          where: { id: user.id },
          data: { onboardingCompleted: true, onboardingStep: 10 },
        })
        .catch(() => null);
    }
  }

  return {
    step: user.onboardingStep || 1,
    onboardingCompleted: isCompleted,
    emailVerified: Boolean(user.emailVerifiedAt),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerifiedAt: user.emailVerifiedAt,
    },
    profile: user.onboardingProfile,
  };
}

export async function setOnboardingPassword(userId: string, password: string) {
  // Validate 5 complexity rules
  if (password.length < 8) {
    throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
  }
  if (!/[a-z]/.test(password)) {
    throw new Error('Le mot de passe doit contenir au moins une lettre minuscule.');
  }
  if (!/[A-Z]/.test(password)) {
    throw new Error('Le mot de passe doit contenir au moins une lettre majuscule.');
  }
  if (!/[0-9]/.test(password)) {
    throw new Error('Le mot de passe doit contenir au moins un chiffre.');
  }
  if (!/[^a-zA-Z0-9]/.test(password)) {
    throw new Error('Le mot de passe doit contenir au moins un caractère spécial.');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
  if (!user) throw new Error('Utilisateur introuvable');

  const passwordHash = await bcrypt.hash(password, 12);

  // Generate 6 digit OTP
  const rawCode = Math.floor(100000 + Math.random() * 900000).toString();
  const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Invalidate previous OTPs for this email
  await prisma.emailVerificationOtp.updateMany({
    where: { email: user.email, usedAt: null },
    data: { usedAt: new Date() },
  });

  // Insert fresh OTP
  await prisma.emailVerificationOtp.create({
    data: {
      email: user.email,
      codeHash,
      expiresAt,
    },
  });

  // Update user with password hash and move to step 2
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      onboardingStep: 2,
    },
  });

  // Send OTP Email via Resend (or fallback log)
  await sendOtpEmail(user.email, rawCode, user.name || undefined);

  return {
    success: true,
    step: 2,
    email: user.email,
  };
}

export async function verifyEmailOtp(userId: string, code: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, onboardingStep: true },
  });
  if (!user) throw new Error('Utilisateur introuvable');

  const cleanCode = code.trim().replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    throw new Error('Le code de vérification doit comporter 6 chiffres.');
  }

  const latestOtp = await prisma.emailVerificationOtp.findFirst({
    where: {
      email: user.email,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!latestOtp) {
    throw new Error('Code expiré ou introuvable. Veuillez demander un nouveau code.');
  }

  if (latestOtp.attempts >= 5) {
    throw new Error('Nombre maximal de tentatives dépassé. Veuillez demander un nouveau code.');
  }

  // Increment attempts
  await prisma.emailVerificationOtp.update({
    where: { id: latestOtp.id },
    data: { attempts: { increment: 1 } },
  });

  const hashedInput = crypto.createHash('sha256').update(cleanCode).digest('hex');
  if (hashedInput !== latestOtp.codeHash) {
    throw new Error('Code de vérification incorrect. Veuillez réessayer.');
  }

  // Mark OTP used
  await prisma.emailVerificationOtp.update({
    where: { id: latestOtp.id },
    data: { usedAt: new Date() },
  });

  // Mark user verified and advance step
  await prisma.user.update({
    where: { id: userId },
    data: {
      emailVerifiedAt: new Date(),
      onboardingStep: Math.max(user.onboardingStep || 1, 3),
    },
  });

  return {
    success: true,
    step: 3,
  };
}

export async function resendEmailOtp(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
  if (!user) throw new Error('Utilisateur introuvable');

  // Rate limit: 60s
  const recentOtp = await prisma.emailVerificationOtp.findFirst({
    where: {
      email: user.email,
      createdAt: { gt: new Date(Date.now() - 60 * 1000) },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentOtp) {
    throw new Error('Veuillez patienter 60 secondes avant de demander un nouveau code.');
  }

  // Invalidate previous
  await prisma.emailVerificationOtp.updateMany({
    where: { email: user.email, usedAt: null },
    data: { usedAt: new Date() },
  });

  const rawCode = Math.floor(100000 + Math.random() * 900000).toString();
  const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.emailVerificationOtp.create({
    data: {
      email: user.email,
      codeHash,
      expiresAt,
    },
  });

  await sendOtpEmail(user.email, rawCode, user.name || undefined);

  return { success: true };
}

export async function updateOnboardingEmail(userId: string, newEmail: string) {
  const cleanEmail = newEmail.trim().toLowerCase();
  if (!cleanEmail.includes('@') || cleanEmail.length < 5) {
    throw new Error('Adresse email invalide.');
  }

  const existing = await prisma.user.findUnique({
    where: { email: cleanEmail },
    select: { id: true },
  });
  if (existing && existing.id !== userId) {
    throw new Error('Cette adresse email est déjà utilisée par un autre compte.');
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      email: cleanEmail,
      emailVerifiedAt: null,
    },
    select: { id: true, email: true, name: true },
  });

  // Generate and send new OTP
  const rawCode = Math.floor(100000 + Math.random() * 900000).toString();
  const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.emailVerificationOtp.updateMany({
    where: { email: cleanEmail, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.emailVerificationOtp.create({
    data: {
      email: cleanEmail,
      codeHash,
      expiresAt,
    },
  });

  await sendOtpEmail(cleanEmail, rawCode, user.name || undefined);

  return { success: true, email: cleanEmail };
}

export async function updateOnboardingStepData(
  userId: string,
  step: number,
  data: Record<string, unknown>,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, onboardingStep: true },
  });
  if (!user) throw new Error('Utilisateur introuvable');

  const updateData: Prisma.OnboardingProfileUpdateInput = {};

  if (step === 3 && data.phone !== undefined) {
    const phone = pickString(data, 'phone');
    updateData.phone = phone?.trim() || null;
  } else if (step === 4) {
    const addr = pickString(data, 'billingAddress');
    const country = pickString(data, 'billingCountry');
    const state = pickString(data, 'billingState');
    const city = pickString(data, 'billingCity');
    const zip = pickString(data, 'billingZip');
    if (addr !== undefined) updateData.billingAddress = addr.trim();
    if (country !== undefined) updateData.billingCountry = country.trim();
    if (state !== undefined) updateData.billingState = state.trim();
    if (city !== undefined) updateData.billingCity = city.trim();
    if (zip !== undefined) updateData.billingZip = zip.trim();
  } else if (step === 5 && data.usageType !== undefined) {
    const usageType = pickString(data, 'usageType');
    if (usageType !== undefined) updateData.usageType = usageType;
  } else if (step === 6 && data.plansToResell !== undefined) {
    updateData.plansToResell = Boolean(data.plansToResell);
  } else if (step === 7) {
    const cat = pickString(data, 'industryCategory');
    const subcat = pickString(data, 'industrySubcategory');
    if (cat !== undefined) updateData.industryCategory = cat;
    if (subcat !== undefined) updateData.industrySubcategory = subcat;
  } else if (step === 8 && data.customerCountRange !== undefined) {
    const range = pickString(data, 'customerCountRange');
    if (range !== undefined) updateData.customerCountRange = range;
  } else if (step === 9 && Array.isArray(data.primaryFocus)) {
    updateData.primaryFocus = (data.primaryFocus as unknown[]).filter(
      (s): s is string => typeof s === 'string',
    );
  }

  if (Object.keys(updateData).length > 0) {
    await prisma.onboardingProfile.update({
      where: { userId },
      data: updateData,
    });
  }

  const nextStep = Math.min(10, Math.max(user.onboardingStep, step + 1));
  await prisma.user.update({
    where: { id: userId },
    data: { onboardingStep: nextStep },
  });

  return {
    success: true,
    step: nextStep,
  };
}

export async function completeOnboarding(
  userId: string,
  data: { existingPlatforms?: string[] | undefined; skip?: boolean | undefined } = {},
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { onboardingProfile: true },
  });
  if (!user || !user.onboardingProfile) {
    throw new Error('Profil utilisateur ou onboarding introuvable');
  }

  const profile = user.onboardingProfile;
  const isAgencyFlow =
    profile.usageType === 'SAAS_ENTREPRENEUR' ||
    profile.usageType === 'MARKETING_AGENCY' ||
    profile.plansToResell === true;

  // Palier choisi à l'inscription (STARTER | UNLIMITED | PRO), traduit
  // vers la matrice d'entitlements et posé sur l'organisation principale.
  // Les sous-comptes en héritent via l'agence (voir resolve-plan.ts).
  const subscribedPlan = toDbPlan(planFromSignupChoice(profile.selectedPlan));

  const result = await prisma.$transaction(async (tx) => {
    // 1. Update platforms if provided
    if (Array.isArray(data.existingPlatforms)) {
      await tx.onboardingProfile.update({
        where: { userId },
        data: {
          existingPlatforms: data.existingPlatforms,
          completedAt: new Date(),
        },
      });
    } else {
      await tx.onboardingProfile.update({
        where: { userId },
        data: { completedAt: new Date() },
      });
    }

    let targetRedirectUrl = '/fr/app/dashboard';
    let primaryOrgId = '';

    if (isAgencyFlow) {
      // 2a. Agency Flow
      const agencySlug = generateSlug(profile.companyName);

      const agency = await tx.agency.create({
        data: {
          name: profile.companyName,
          slug: agencySlug,
          ownerId: userId,
          enhancedSecurity: true,
        },
      });

      // Update profile with agencyId
      await tx.onboardingProfile.update({
        where: { userId },
        data: { agencyId: agency.id },
      });

      // Create Parent Organization (Agency HQ)
      const parentOrg = await tx.organization.create({
        data: {
          name: profile.companyName,
          slug: `${agencySlug}-hq`,
          ownerId: userId,
          agencyId: agency.id,
          kind: 'PRIMARY',
          accountType: 'AGENCY_OWN',
          plan: subscribedPlan,
          friendlyName: profile.companyName,
          legalName: profile.companyName,
          currency: 'XOF',
          platformLanguage: 'fr',
          outboundLanguage: 'fr',
          timeZone: 'Africa/Abidjan',
          address: profile.billingAddress,
          city: profile.billingCity,
          state: profile.billingState,
          zip: profile.billingZip,
          country: profile.billingCountry || 'Côte d’Ivoire',
          businessNiche: profile.industryCategory || 'Services Professionnels',
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: parentOrg.id,
          userId,
          role: 'OWNER',
        },
      });

      // Provision First Client Sub-Account
      const subAccount = await tx.organization.create({
        data: {
          name: `${profile.companyName} (Principal)`,
          slug: `${agencySlug}-sub-1`,
          ownerId: userId,
          agencyId: agency.id,
          parentOrganizationId: parentOrg.id,
          kind: 'SUB_ACCOUNT',
          accountType: 'CLIENT',
          friendlyName: profile.companyName,
          legalName: profile.companyName,
          currency: 'XOF',
          platformLanguage: 'fr',
          outboundLanguage: 'fr',
          timeZone: 'Africa/Abidjan',
          address: profile.billingAddress,
          city: profile.billingCity,
          state: profile.billingState,
          zip: profile.billingZip,
          country: profile.billingCountry || 'Côte d’Ivoire',
          businessNiche: profile.industryCategory || 'Services Professionnels',
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: subAccount.id,
          userId,
          role: 'OWNER',
        },
      });

      primaryOrgId = subAccount.id;
      targetRedirectUrl = '/fr/agency/sub-accounts';
    } else {
      // 2b. Direct Business Owner Flow
      const orgSlug = generateSlug(profile.companyName);

      const org = await tx.organization.create({
        data: {
          name: profile.companyName,
          slug: orgSlug,
          ownerId: userId,
          kind: 'PRIMARY',
          accountType: 'CLIENT',
          plan: subscribedPlan,
          friendlyName: profile.companyName,
          legalName: profile.companyName,
          currency: 'XOF',
          platformLanguage: 'fr',
          outboundLanguage: 'fr',
          timeZone: 'Africa/Abidjan',
          address: profile.billingAddress,
          city: profile.billingCity,
          state: profile.billingState,
          zip: profile.billingZip,
          country: profile.billingCountry || 'Côte d’Ivoire',
          businessNiche: profile.industryCategory || 'Services Professionnels',
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: org.id,
          userId,
          role: 'OWNER',
        },
      });

      primaryOrgId = org.id;
      targetRedirectUrl = '/fr/app/dashboard';
    }

    // 3. Mark user onboarding completed
    await tx.user.update({
      where: { id: userId },
      data: {
        onboardingCompleted: true,
        onboardingStep: 10,
      },
    });

    return {
      redirectUrl: targetRedirectUrl,
      organizationId: primaryOrgId,
    };
  });

  return {
    success: true,
    ...result,
  };
}

async function sendOtpEmail(to: string, code: string, name?: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Syncrolum <noreply@syncrolum.com>';

  const subject = `${code} est votre code de vérification Syncrolum`;
  const formattedCode = `${code.slice(0, 3)} ${code.slice(3)}`;
  const greeting = name ? `Bonjour ${name},` : 'Bonjour,';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
      <div style="margin-bottom: 24px; text-align: center;">
        <h2 style="color: #0f766e; margin: 0; font-size: 24px; font-weight: 700;">Syncrolum</h2>
      </div>
      <p style="font-size: 15px; color: #334155; line-height: 24px; margin-bottom: 16px;">
        ${greeting}
      </p>
      <p style="font-size: 15px; color: #334155; line-height: 24px; margin-bottom: 24px;">
        Merci de vous être inscrit sur Syncrolum. Pour vérifier votre adresse email et sécuriser votre compte, veuillez saisir le code de vérification ci-dessous :
      </p>
      <div style="background-color: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-family: monospace, Courier; font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #0f766e;">
          ${formattedCode}
        </span>
      </div>
      <p style="font-size: 13px; color: #64748b; line-height: 20px; margin-bottom: 8px;">
        Ce code expirera dans <strong>10 minutes</strong>. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.
      </p>
      <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
      <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
        © ${new Date().getFullYear()} Syncrolum. Tous droits réservés.
      </p>
    </div>
  `;

  if (apiKey) {
    try {
      const mailer = createMailer({ RESEND_API_KEY: apiKey, EMAIL_FROM: from });
      await mailer.send({ to, subject, html });
    } catch (err) {
      log.warn('onboarding.otp.email_failed', {
        err: err instanceof Error ? err.message : String(err),
      });
    }
  } else {
    log.info('onboarding.otp.email_simulated', { recipient: to, code });
  }
}
