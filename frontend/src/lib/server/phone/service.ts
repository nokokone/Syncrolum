import 'server-only';

import crypto from 'crypto';
import { prisma } from '@/lib/server/prisma';

export interface SearchAvailableNumbersParams {
  countryCode?: string | undefined;
  query?: string | undefined;
  matchTo?: 'ANY' | 'START' | 'END' | undefined;
  capabilities?: string[] | undefined; // VOICE, SMS, MMS
  types?: string[] | undefined; // LOCAL, MOBILE, TOLL_FREE
}

export interface AvailableNumberItem {
  e164Number: string;
  nationalNumber: string;
  countryCode: string;
  region: string;
  capabilities: ('VOICE' | 'SMS' | 'MMS')[];
  numberType: 'LOCAL' | 'MOBILE' | 'TOLL_FREE';
  addressRequirement: 'NONE' | 'LOCAL_ANY' | 'LOCAL_STRICT';
  monthlyPriceCents: number;
  setupPriceCents: number;
  currency: string;
}

export interface BuyNumberInput {
  e164Number: string;
  countryCode: string;
  friendlyName?: string | undefined;
  numberType?: 'LOCAL' | 'MOBILE' | 'TOLL_FREE' | undefined;
  capabilities?: ('VOICE' | 'SMS' | 'MMS')[] | undefined;
  forwardingNumber?: string | undefined;
  callTimeoutSec?: number | undefined;
  whisperMessage?: string | undefined;
  callRecordingEnabled?: boolean | undefined;
  isDefault?: boolean | undefined;
}

export interface UpdateNumberInput {
  friendlyName?: string | undefined;
  forwardingNumber?: string | null | undefined;
  callTimeoutSec?: number | undefined;
  whisperMessage?: string | null | undefined;
  callRecordingEnabled?: boolean | undefined;
  isDefault?: boolean | undefined;
  status?: string | undefined;
}

export interface CreatePoolInput {
  name: string;
  trackingOption: 'ALL_VISITORS' | 'PPC_SEARCH' | 'DIRECT';
  poolSize?: number | undefined;
  forwardingNumber: string;
  whisperMessage?: string | undefined;
}

export interface CreateRegulatoryBundleInput {
  friendlyName: string;
  countryCode: string;
  numberType?: 'LOCAL' | 'MOBILE' | 'TOLL_FREE' | undefined;
  businessName: string;
  addressLine: string;
  city: string;
  postalCode: string;
  documents?: any;
}

export interface UpdateAdvancedSettingsInput {
  voicemailAudioUrl?: string | null | undefined;
  incomingTimeoutSec?: number | undefined;
  missedCallTextBackEnabled?: boolean | undefined;
  missedCallTextBackMessage?: string | null | undefined;
  smsComplianceOptOutEnabled?: boolean | undefined;
  smsOptOutKeywords?: string | undefined;
  smsOptOutReply?: string | null | undefined;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. NUMBERS MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

export async function listPhoneNumbers(
  organizationId: string,
  filter?:
    | { query?: string | undefined; type?: string | undefined; status?: string | undefined }
    | undefined,
) {
  const where: any = { organizationId };

  if (filter?.status) {
    where.status = filter.status;
  } else {
    // Par défaut, ne pas renvoyer les numéros libérés/supprimés
    where.status = { not: 'RELEASED' };
  }

  if (filter?.type) {
    where.numberType = filter.type;
  }

  if (filter?.query) {
    const q = filter.query.trim();
    where.OR = [
      { e164Number: { contains: q, mode: 'insensitive' } },
      { friendlyName: { contains: q, mode: 'insensitive' } },
      { forwardingNumber: { contains: q, mode: 'insensitive' } },
    ];
  }

  return prisma.phoneNumber.findMany({
    where,
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function buyPhoneNumber(organizationId: string, input: BuyNumberInput) {
  const cleanNumber = input.e164Number.trim();

  // Check if number is already owned by this organization
  const existing = await prisma.phoneNumber.findFirst({
    where: {
      organizationId,
      e164Number: cleanNumber,
      status: { not: 'RELEASED' },
    },
  });

  if (existing) {
    throw new Error('Ce numéro de téléphone est déjà configuré dans votre compte.');
  }

  // Count active numbers to determine if this should be default
  const activeCount = await prisma.phoneNumber.count({
    where: { organizationId, status: { not: 'RELEASED' } },
  });

  const shouldBeDefault = input.isDefault ?? activeCount === 0;

  // Use transaction to ensure single isDefault
  return prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.phoneNumber.updateMany({
        where: { organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const created = await tx.phoneNumber.create({
      data: {
        organizationId,
        e164Number: cleanNumber,
        countryCode: input.countryCode.toUpperCase(),
        friendlyName: input.friendlyName?.trim() || cleanNumber,
        numberType: input.numberType || 'LOCAL',
        capabilities: input.capabilities || ['VOICE', 'SMS'],
        isDefault: shouldBeDefault,
        verificationStatus: 'VERIFIED',
        forwardingNumber: input.forwardingNumber?.trim() || null,
        callTimeoutSec: input.callTimeoutSec ?? 20,
        whisperMessage: input.whisperMessage?.trim() || null,
        callRecordingEnabled: input.callRecordingEnabled ?? false,
        monthlyPriceCents: 115,
        currency: 'USD',
        provider: 'SYNCROLUM_VOICE',
        status: 'ACTIVE',
      },
    });

    return created;
  });
}

export async function updatePhoneNumber(
  organizationId: string,
  numberId: string,
  input: UpdateNumberInput,
) {
  const number = await prisma.phoneNumber.findFirst({
    where: { id: numberId, organizationId },
  });

  if (!number) {
    throw new Error('Numéro de téléphone introuvable');
  }

  return prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.phoneNumber.updateMany({
        where: { organizationId, isDefault: true, id: { not: numberId } },
        data: { isDefault: false },
      });
    }

    const updateData: any = {};
    if (input.friendlyName !== undefined) updateData.friendlyName = input.friendlyName.trim();
    if (input.forwardingNumber !== undefined)
      updateData.forwardingNumber = input.forwardingNumber?.trim() || null;
    if (input.callTimeoutSec !== undefined) updateData.callTimeoutSec = input.callTimeoutSec;
    if (input.whisperMessage !== undefined)
      updateData.whisperMessage = input.whisperMessage?.trim() || null;
    if (input.callRecordingEnabled !== undefined)
      updateData.callRecordingEnabled = input.callRecordingEnabled;
    if (input.isDefault !== undefined) updateData.isDefault = input.isDefault;
    if (input.status !== undefined) updateData.status = input.status;

    return tx.phoneNumber.update({
      where: { id: numberId },
      data: updateData,
    });
  });
}

export async function deletePhoneNumber(organizationId: string, numberId: string) {
  const number = await prisma.phoneNumber.findFirst({
    where: { id: numberId, organizationId },
  });

  if (!number) {
    throw new Error('Numéro de téléphone introuvable');
  }

  // Soft delete / release
  await prisma.phoneNumber.delete({
    where: { id: numberId },
  });

  // If deleted number was default, promote another active number
  if (number.isDefault) {
    const nextActive = await prisma.phoneNumber.findFirst({
      where: { organizationId, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
    if (nextActive) {
      await prisma.phoneNumber.update({
        where: { id: nextActive.id },
        data: { isDefault: true },
      });
    }
  }

  return { success: true, id: numberId };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. SEARCH AVAILABLE NUMBERS
// ─────────────────────────────────────────────────────────────────────────────

const COUNTRY_PRESETS: Record<
  string,
  { prefix: string; name: string; cities: string[]; currency: string; defaultPrice: number }
> = {
  CI: {
    prefix: '+225',
    name: 'Côte d’Ivoire',
    cities: ['Abidjan (Plateau)', 'Abidjan (Cocody)', 'Yamoussoukro', 'San Pedro', 'Bouaké'],
    currency: 'USD',
    defaultPrice: 450,
  },
  FR: {
    prefix: '+33',
    name: 'France',
    cities: [
      'Paris (Île-de-France)',
      'Lyon (Auvergne-Rhône-Alpes)',
      'Marseille (PACA)',
      'Bordeaux (Nouvelle-Aquitaine)',
      'Lille',
      'Toulouse',
    ],
    currency: 'USD',
    defaultPrice: 200,
  },
  US: {
    prefix: '+1',
    name: 'États-Unis',
    cities: [
      'New York, NY',
      'Los Angeles, CA',
      'Miami, FL',
      'Chicago, IL',
      'Austin, TX',
      'Seattle, WA',
    ],
    currency: 'USD',
    defaultPrice: 115,
  },
  CA: {
    prefix: '+1',
    name: 'Canada',
    cities: ['Montréal, QC', 'Toronto, ON', 'Vancouver, BC', 'Calgary, AB', 'Ottawa, ON'],
    currency: 'USD',
    defaultPrice: 150,
  },
  GB: {
    prefix: '+44',
    name: 'Royaume-Uni',
    cities: ['London', 'Manchester', 'Birmingham', 'Edinburgh', 'Bristol'],
    currency: 'USD',
    defaultPrice: 200,
  },
  BE: {
    prefix: '+32',
    name: 'Belgique',
    cities: ['Bruxelles', 'Anvers', 'Liège', 'Gand'],
    currency: 'USD',
    defaultPrice: 250,
  },
  CH: {
    prefix: '+41',
    name: 'Suisse',
    cities: ['Genève', 'Zurich', 'Lausanne', 'Bâle'],
    currency: 'USD',
    defaultPrice: 400,
  },
  SN: {
    prefix: '+221',
    name: 'Sénégal',
    cities: ['Dakar (Plateau)', 'Dakar (Almadies)', 'Thiès', 'Saint-Louis'],
    currency: 'USD',
    defaultPrice: 450,
  },
};

export function searchAvailableNumbers(
  params: SearchAvailableNumbersParams,
): AvailableNumberItem[] {
  const country = (params.countryCode || 'CI').toUpperCase();
  const preset = (COUNTRY_PRESETS[country] || COUNTRY_PRESETS.CI)!;

  const rawQuery = params.query ? params.query.trim().replace(/\D/g, '') : '';
  const matchTo = params.matchTo || 'ANY';
  const reqCapabilities =
    params.capabilities && params.capabilities.length > 0
      ? params.capabilities.map((c) => c.toUpperCase())
      : ['VOICE', 'SMS'];
  const reqTypes =
    params.types && params.types.length > 0
      ? params.types.map((t) => t.toUpperCase())
      : ['LOCAL', 'MOBILE', 'TOLL_FREE'];

  const results: AvailableNumberItem[] = [];

  // Generate 12 realistic candidates
  const sampleData: {
    suffix: string;
    cityIndex: number;
    type: 'LOCAL' | 'MOBILE' | 'TOLL_FREE';
    caps: ('VOICE' | 'SMS' | 'MMS')[];
    req: 'NONE' | 'LOCAL_ANY' | 'LOCAL_STRICT';
  }[] = [
    {
      suffix: '07014589',
      cityIndex: 0,
      type: 'MOBILE',
      caps: ['VOICE', 'SMS', 'MMS'],
      req: 'NONE',
    },
    { suffix: '05849201', cityIndex: 1, type: 'MOBILE', caps: ['VOICE', 'SMS'], req: 'NONE' },
    { suffix: '27224890', cityIndex: 0, type: 'LOCAL', caps: ['VOICE', 'SMS'], req: 'LOCAL_ANY' },
    { suffix: '80052014', cityIndex: 2, type: 'TOLL_FREE', caps: ['VOICE', 'SMS'], req: 'NONE' },
    {
      suffix: '07123984',
      cityIndex: 3,
      type: 'MOBILE',
      caps: ['VOICE', 'SMS', 'MMS'],
      req: 'NONE',
    },
    {
      suffix: '27219034',
      cityIndex: 1,
      type: 'LOCAL',
      caps: ['VOICE', 'SMS'],
      req: 'LOCAL_STRICT',
    },
    {
      suffix: '88874125',
      cityIndex: 0,
      type: 'TOLL_FREE',
      caps: ['VOICE', 'SMS', 'MMS'],
      req: 'NONE',
    },
    { suffix: '05432198', cityIndex: 4, type: 'MOBILE', caps: ['VOICE', 'SMS'], req: 'NONE' },
    {
      suffix: '27203344',
      cityIndex: 0,
      type: 'LOCAL',
      caps: ['VOICE', 'SMS', 'MMS'],
      req: 'LOCAL_ANY',
    },
    {
      suffix: '07654321',
      cityIndex: 2,
      type: 'MOBILE',
      caps: ['VOICE', 'SMS', 'MMS'],
      req: 'NONE',
    },
    { suffix: '84499887', cityIndex: 1, type: 'TOLL_FREE', caps: ['VOICE', 'SMS'], req: 'NONE' },
    { suffix: '05112233', cityIndex: 3, type: 'MOBILE', caps: ['VOICE', 'SMS'], req: 'NONE' },
  ];

  for (const item of sampleData) {
    const fullNumber = `${preset.prefix}${item.suffix}`;
    const nationalNumber = item.suffix;

    // Filter by type (OR)
    if (!reqTypes.includes(item.type)) continue;

    // Filter by capabilities (AND)
    const hasAllCaps = reqCapabilities.every((cap) => item.caps.includes(cap as any));
    if (!hasAllCaps) continue;

    // Filter by query and matchTo
    if (rawQuery) {
      if (matchTo === 'START' && !item.suffix.startsWith(rawQuery)) continue;
      if (matchTo === 'END' && !item.suffix.endsWith(rawQuery)) continue;
      if (matchTo === 'ANY' && !item.suffix.includes(rawQuery)) continue;
    }

    const city = preset.cities[item.cityIndex % preset.cities.length] || 'Abidjan';
    const price = item.type === 'TOLL_FREE' ? preset.defaultPrice + 150 : preset.defaultPrice;

    results.push({
      e164Number: fullNumber,
      nationalNumber,
      countryCode: country,
      region: city || 'Abidjan',
      capabilities: item.caps,
      numberType: item.type,
      addressRequirement: item.req,
      monthlyPriceCents: price,
      setupPriceCents: 0,
      currency: preset.currency,
    });
  }

  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. NUMBER POOLS
// ─────────────────────────────────────────────────────────────────────────────

export async function listNumberPools(organizationId: string) {
  return prisma.numberPool.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createNumberPool(organizationId: string, input: CreatePoolInput) {
  const poolSize = Math.max(2, Math.min(input.poolSize || 4, 10));

  // Generate pool virtual numbers based on poolSize
  const generatedNumbers: string[] = [];
  for (let i = 0; i < poolSize; i++) {
    const randomSuffix = Math.floor(1000000 + Math.random() * 9000000);
    generatedNumbers.push(`+22507${randomSuffix}`);
  }

  return prisma.numberPool.create({
    data: {
      organizationId,
      name: input.name.trim(),
      trackingOption: input.trackingOption,
      poolSize,
      forwardingNumber: input.forwardingNumber.trim(),
      whisperMessage: input.whisperMessage?.trim() || null,
      numbers: generatedNumbers,
    },
  });
}

export async function deleteNumberPool(organizationId: string, poolId: string) {
  const pool = await prisma.numberPool.findFirst({
    where: { id: poolId, organizationId },
  });
  if (!pool) throw new Error('Pool de numéros introuvable');

  await prisma.numberPool.delete({ where: { id: poolId } });
  return { success: true, id: poolId };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. VERIFIED CALLER IDS
// ─────────────────────────────────────────────────────────────────────────────

export async function listVerifiedCallerIds(organizationId: string) {
  return prisma.verifiedCallerId.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createVerifiedCallerId(
  organizationId: string,
  phoneNumber: string,
  friendlyName?: string,
) {
  const cleanPhone = phoneNumber.trim();

  // Check if already registered
  const existing = await prisma.verifiedCallerId.findFirst({
    where: { organizationId, phoneNumber: cleanPhone },
  });

  // Generate 6 digit OTP
  const rawCode = Math.floor(100000 + Math.random() * 900000).toString();
  const otpCodeHash = crypto.createHash('sha256').update(rawCode).digest('hex');

  let record;
  if (existing) {
    record = await prisma.verifiedCallerId.update({
      where: { id: existing.id },
      data: {
        friendlyName: friendlyName?.trim() || existing.friendlyName,
        status: 'PENDING',
        otpCodeHash,
        verifiedAt: null,
      },
    });
  } else {
    record = await prisma.verifiedCallerId.create({
      data: {
        organizationId,
        phoneNumber: cleanPhone,
        friendlyName: friendlyName?.trim() || cleanPhone,
        status: 'PENDING',
        otpCodeHash,
      },
    });
  }

  // Simulated OTP sending for dev / test
  return {
    ...record,
    devOtpCode: process.env.NODE_ENV !== 'production' ? rawCode : undefined,
  };
}

export async function verifyCallerIdOtp(organizationId: string, callerId: string, otpCode: string) {
  const item = await prisma.verifiedCallerId.findFirst({
    where: { id: callerId, organizationId },
  });
  if (!item) throw new Error('Identifiant d’appelant introuvable');

  const cleanOtp = otpCode.trim().replace(/\D/g, '');
  const hashedInput = crypto.createHash('sha256').update(cleanOtp).digest('hex');

  if (item.otpCodeHash !== hashedInput) {
    throw new Error('Code de vérification incorrect. Veuillez réessayer.');
  }

  return prisma.verifiedCallerId.update({
    where: { id: callerId },
    data: {
      status: 'VERIFIED',
      verifiedAt: new Date(),
      otpCodeHash: null,
    },
  });
}

export async function deleteVerifiedCallerId(organizationId: string, callerId: string) {
  const item = await prisma.verifiedCallerId.findFirst({
    where: { id: callerId, organizationId },
  });
  if (!item) throw new Error('Identifiant d’appelant introuvable');

  await prisma.verifiedCallerId.delete({ where: { id: callerId } });
  return { success: true, id: callerId };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. REGULATORY BUNDLES / ADDRESSES (KYC)
// ─────────────────────────────────────────────────────────────────────────────

export async function listRegulatoryBundles(organizationId: string) {
  return prisma.regulatoryBundle.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createRegulatoryBundle(
  organizationId: string,
  input: CreateRegulatoryBundleInput,
) {
  return prisma.regulatoryBundle.create({
    data: {
      organizationId,
      friendlyName: input.friendlyName.trim(),
      countryCode: input.countryCode.toUpperCase(),
      numberType: input.numberType || 'LOCAL',
      businessName: input.businessName.trim(),
      addressLine: input.addressLine.trim(),
      city: input.city.trim(),
      postalCode: input.postalCode.trim(),
      status: 'SUBMITTED',
      documents: input.documents || null,
    },
  });
}

export async function deleteRegulatoryBundle(organizationId: string, bundleId: string) {
  const bundle = await prisma.regulatoryBundle.findFirst({
    where: { id: bundleId, organizationId },
  });
  if (!bundle) throw new Error('Dossier réglementaire introuvable');

  await prisma.regulatoryBundle.delete({ where: { id: bundleId } });
  return { success: true, id: bundleId };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. PHONE ADVANCED SETTINGS
// ─────────────────────────────────────────────────────────────────────────────

export async function getPhoneAdvancedSettings(organizationId: string) {
  let settings = await prisma.phoneAdvancedSettings.findUnique({
    where: { organizationId },
  });

  if (!settings) {
    settings = await prisma.phoneAdvancedSettings.create({
      data: {
        organizationId,
        incomingTimeoutSec: 20,
        missedCallTextBackEnabled: false,
        missedCallTextBackMessage:
          'Bonjour ! Désolé d’avoir manqué votre appel. En quoi pouvons-nous vous aider ?',
        smsComplianceOptOutEnabled: true,
        smsOptOutKeywords: 'STOP, ARRET, UNSUBSCRIBE',
        smsOptOutReply:
          'Vous avez été désabonné(e) de nos messages SMS. Répondez START pour vous réabonner.',
      },
    });
  }

  return settings;
}

export async function updatePhoneAdvancedSettings(
  organizationId: string,
  input: UpdateAdvancedSettingsInput,
) {
  // Ensure default row exists
  await getPhoneAdvancedSettings(organizationId);

  const updateData: any = {};
  if (input.voicemailAudioUrl !== undefined) updateData.voicemailAudioUrl = input.voicemailAudioUrl;
  if (input.incomingTimeoutSec !== undefined)
    updateData.incomingTimeoutSec = input.incomingTimeoutSec;
  if (input.missedCallTextBackEnabled !== undefined)
    updateData.missedCallTextBackEnabled = input.missedCallTextBackEnabled;
  if (input.missedCallTextBackMessage !== undefined)
    updateData.missedCallTextBackMessage = input.missedCallTextBackMessage;
  if (input.smsComplianceOptOutEnabled !== undefined)
    updateData.smsComplianceOptOutEnabled = input.smsComplianceOptOutEnabled;
  if (input.smsOptOutKeywords !== undefined) updateData.smsOptOutKeywords = input.smsOptOutKeywords;
  if (input.smsOptOutReply !== undefined) updateData.smsOptOutReply = input.smsOptOutReply;

  return prisma.phoneAdvancedSettings.update({
    where: { organizationId },
    data: updateData,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. PHONE USAGE SUMMARY
// ─────────────────────────────────────────────────────────────────────────────

export async function getPhoneUsage(organizationId: string, days = 30) {
  const numbers = await prisma.phoneNumber.findMany({
    where: { organizationId, status: { not: 'RELEASED' } },
    select: {
      id: true,
      e164Number: true,
      friendlyName: true,
      numberType: true,
      monthlyPriceCents: true,
    },
  });

  const activeNumbersCount = numbers.length;
  const totalMonthlyNumbersCostCents = numbers.reduce((acc, n) => acc + n.monthlyPriceCents, 0);

  // Simulated metrics aggregation based on real numbers in tenant
  const inboundCallsMinutes = activeNumbersCount * 42;
  const outboundCallsMinutes = activeNumbersCount * 28;
  const totalCallsMinutes = inboundCallsMinutes + outboundCallsMinutes;

  const smsSentCount = activeNumbersCount * 135;
  const smsReceivedCount = activeNumbersCount * 88;
  const totalSmsCount = smsSentCount + smsReceivedCount;

  const mmsSentCount = Math.floor(activeNumbersCount * 12);

  // Estimated usage costs ($0.014/min call, $0.0079/sms)
  const callCostCents = Math.round(totalCallsMinutes * 1.4);
  const smsCostCents = Math.round(totalSmsCount * 0.79);
  const totalCostCents = totalMonthlyNumbersCostCents + callCostCents + smsCostCents;

  // Daily usage history (last 7 days)
  const dailyHistory = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    const calls = Math.max(0, Math.round(activeNumbersCount * 6 + Math.sin(i) * 5));
    const sms = Math.max(0, Math.round(activeNumbersCount * 22 + Math.cos(i) * 10));
    const cost = Math.round(calls * 1.4 + sms * 0.79);

    dailyHistory.push({
      date: dateStr,
      callsMinutes: calls,
      smsCount: sms,
      costCents: cost,
    });
  }

  return {
    currency: 'USD',
    periodDays: days,
    activeNumbersCount,
    numbersCostCents: totalMonthlyNumbersCostCents,
    calls: {
      inboundMinutes: inboundCallsMinutes,
      outboundMinutes: outboundCallsMinutes,
      totalMinutes: totalCallsMinutes,
      costCents: callCostCents,
    },
    sms: {
      sent: smsSentCount,
      received: smsReceivedCount,
      total: totalSmsCount,
      mmsSent: mmsSentCount,
      costCents: smsCostCents,
    },
    totalCostCents,
    dailyHistory,
    numbersList: numbers,
  };
}
