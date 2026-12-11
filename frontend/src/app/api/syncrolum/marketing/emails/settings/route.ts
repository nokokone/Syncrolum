export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import type { Prisma } from '@prisma/client';

const settingsPatchSchema = z.object({
  attributionWindowDays: z.number().int().min(1).max(90).optional(),
  attributionScope: z.enum(['ALL_CAMPAIGNS', 'WITH_PRODUCTS']).optional(),
  testSenderEmail: z.string().email().optional().nullable(),
  testRecipientsJson: z.array(z.string().email()).optional(),
  customFontsJson: z.array(z.string()).optional(),
  clickTrackingDefault: z.boolean().optional(),
  utmTrackingDefault: z.boolean().optional(),
  utmDefaultsJson: z
    .object({
      source: z.string().optional(),
      medium: z.string().optional(),
      campaign: z.string().optional(),
      custom: z.array(z.object({ key: z.string(), value: z.string() })).optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  let settings = await prisma.emailMarketingSettings.findUnique({
    where: { organizationId: gate.organizationId },
  });

  if (!settings) {
    settings = await prisma.emailMarketingSettings.create({
      data: {
        organizationId: gate.organizationId,
        attributionWindowDays: 5,
        attributionScope: 'ALL_CAMPAIGNS',
        verifiedSendersJson: [],
        testRecipientsJson: [],
        customFontsJson: ['Roboto', 'Open Sans', 'Montserrat', 'Lato', 'Poppins'],
        clickTrackingDefault: true,
        utmTrackingDefault: false,
        utmDefaultsJson: { source: 'syncrolum', medium: 'email', campaign: '{{campaign_name}}' },
      },
    });
  }

  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = settingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await prisma.emailMarketingSettings.upsert({
    where: { organizationId: gate.organizationId },
    create: {
      organizationId: gate.organizationId,
      attributionWindowDays: parsed.data.attributionWindowDays ?? 5,
      attributionScope: parsed.data.attributionScope ?? 'ALL_CAMPAIGNS',
      testSenderEmail: parsed.data.testSenderEmail ?? null,
      testRecipientsJson: (parsed.data.testRecipientsJson ?? []) as Prisma.InputJsonValue,
      customFontsJson: (parsed.data.customFontsJson ?? [
        'Roboto',
        'Inter',
      ]) as Prisma.InputJsonValue,
      clickTrackingDefault: parsed.data.clickTrackingDefault ?? true,
      utmTrackingDefault: parsed.data.utmTrackingDefault ?? false,
      utmDefaultsJson: (parsed.data.utmDefaultsJson ?? {}) as Prisma.InputJsonValue,
    },
    update: {
      ...(parsed.data.attributionWindowDays !== undefined
        ? { attributionWindowDays: parsed.data.attributionWindowDays }
        : {}),
      ...(parsed.data.attributionScope !== undefined
        ? { attributionScope: parsed.data.attributionScope }
        : {}),
      ...(parsed.data.testSenderEmail !== undefined
        ? { testSenderEmail: parsed.data.testSenderEmail }
        : {}),
      ...(parsed.data.testRecipientsJson !== undefined
        ? { testRecipientsJson: parsed.data.testRecipientsJson as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.customFontsJson !== undefined
        ? { customFontsJson: parsed.data.customFontsJson as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.clickTrackingDefault !== undefined
        ? { clickTrackingDefault: parsed.data.clickTrackingDefault }
        : {}),
      ...(parsed.data.utmTrackingDefault !== undefined
        ? { utmTrackingDefault: parsed.data.utmTrackingDefault }
        : {}),
      ...(parsed.data.utmDefaultsJson !== undefined
        ? { utmDefaultsJson: parsed.data.utmDefaultsJson as Prisma.InputJsonValue }
        : {}),
    },
  });

  return NextResponse.json({ settings: updated });
}
