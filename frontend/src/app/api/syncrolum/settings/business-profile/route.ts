export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import {
  getBusinessProfile,
  updateBusinessProfile,
  checkUserIsAdmin,
  isUserAgencyAdmin,
} from '@/lib/server/settings/service';

const GeneralSettingsSchema = z.object({
  allowDuplicateOpportunity: z.boolean().optional(),
  mergeFacebookContactsByName: z.boolean().optional(),
  disableContactTimezone: z.boolean().optional(),
  botDetectionEnabled: z.boolean().optional(),
  markEmailsInvalidOnHardBounce: z.boolean().optional(),
  gatherIntelligenceUnknownPhones: z.boolean().optional(),
  verifyEmailOnFirstSend: z.boolean().optional(),
  emailUnsubscribeCompliant: z.boolean().optional(),
  unsubscribeContent: z.string().optional(),
});

const DedupSettingsSchema = z.object({
  allowDuplicateContact: z.boolean().optional(),
  primaryField: z.enum(['EMAIL', 'PHONE']).optional(),
  secondaryField: z.enum(['EMAIL', 'PHONE']).optional().nullable(),
});

const UpdateSchema = z.object({
  friendlyName: z.string().trim().max(100).optional(),
  legalName: z.string().trim().max(100).optional(),
  logoUrl: z.string().trim().url().or(z.literal('')).optional().nullable(),
  businessEmail: z.string().trim().email().optional().nullable(),
  businessPhone: z.string().trim().max(50).optional().nullable(),
  brandedDomain: z.string().trim().max(100).optional().nullable(),
  website: z.string().trim().max(150).optional().nullable(),
  businessNiche: z.string().trim().max(100).optional().nullable(),
  currency: z.string().trim().max(10).optional(),
  registrationNumber: z.string().trim().max(100).optional().nullable(),
  isNotRegistered: z.boolean().optional(),
  operatingRegions: z.array(z.string()).optional(),
  address: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  zip: z.string().trim().max(30).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  timeZone: z.string().trim().max(80).optional(),
  platformLanguage: z.enum(['fr', 'en']).optional(),
  outboundLanguage: z.enum(['fr', 'en']).optional(),
  generalSettings: GeneralSettingsSchema.optional().nullable(),
  dedupSettings: DedupSettingsSchema.optional().nullable(),
  complianceSettings: z.record(z.string(), z.any()).optional().nullable(),
  callSettings: z.record(z.string(), z.any()).optional().nullable(),
  aiFeatureFlags: z.record(z.string(), z.any()).optional().nullable(),
  allowMultipleOpportunitiesPerContact: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  try {
    const profile = await getBusinessProfile(gate.organizationId);
    if (!profile) return jsonError(404, 'Organisation introuvable');
    const isAgencyAdmin = await isUserAgencyAdmin(gate.userId, gate.organizationId);

    return NextResponse.json({
      profile: {
        ...profile,
        locationId: profile.id,
      },
      isAgencyAdmin,
    });
  } catch (err: unknown) {
    return jsonError(500, (err instanceof Error ? err.message : undefined) || 'Erreur serveur');
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: true });
  if (gate instanceof NextResponse) return gate;

  const isAdmin = await checkUserIsAdmin(gate.userId, gate.organizationId);
  if (!isAdmin) {
    return jsonError(403, 'Action réservée aux administrateurs du sous-compte');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Corps JSON invalide');
  }

  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, 'Données invalides', parsed.error.format());
  }

  try {
    const updated = await updateBusinessProfile(gate.organizationId, parsed.data);
    return NextResponse.json({ success: true, profile: updated });
  } catch (err: unknown) {
    return jsonError(
      500,
      (err instanceof Error ? err.message : undefined) || 'Impossible de mettre à jour le profil',
    );
  }
}
