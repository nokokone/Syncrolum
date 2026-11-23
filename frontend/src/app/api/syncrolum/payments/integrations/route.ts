export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const SaveGatewaySchema = z.object({
  provider: z.enum(['BICTORYS', 'SASPAY', 'STRIPE', 'PAYPAL', 'MANUAL']),
  mode: z.enum(['LIVE', 'SANDBOX']).default('SANDBOX'),
  isEnabled: z.boolean().default(false),
  isDefault: z.boolean().default(false),
  credentials: z.record(z.string(), z.string()).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const configs = await prisma.paymentProviderConfig.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'asc' },
    });

    const providersList = ['BICTORYS', 'SASPAY', 'STRIPE', 'PAYPAL', 'MANUAL'] as const;

    const items = providersList.map((p) => {
      const match = configs.find((c) => c.provider === p);
      const creds = (match?.credentialsEncrypted as Record<string, string> | null) || {};
      const maskedCreds: Record<string, string> = {};
      for (const [key, val] of Object.entries(creds)) {
        if (typeof val === 'string' && val.length > 6) {
          maskedCreds[key] = `${val.slice(0, 3)}••••••••${val.slice(-3)}`;
        } else {
          maskedCreds[key] = val ? '••••••••' : '';
        }
      }

      return {
        provider: p,
        id: match?.id ?? null,
        mode: match?.mode ?? 'SANDBOX',
        isEnabled: match?.isEnabled ?? false,
        isDefault: match?.isDefault ?? false,
        credentials: maskedCreds,
        settings: match?.settingsJson ?? {},
        updatedAt: match?.updatedAt ?? null,
      };
    });

    const hasActiveGateway = items.some((item) => item.isEnabled);

    return NextResponse.json({
      success: true,
      data: items,
      hasActiveGateway,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = SaveGatewaySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Champs de passerelle invalides');
    }

    const { provider, mode, isEnabled, isDefault, credentials, settings } = parsed.data;

    // If setting as default, clear default on other providers
    if (isDefault) {
      await prisma.paymentProviderConfig.updateMany({
        where: { organizationId: auth.organizationId },
        data: { isDefault: false },
      });
    }

    const existing = await prisma.paymentProviderConfig.findUnique({
      where: {
        organizationId_provider_mode: {
          organizationId: auth.organizationId,
          provider,
          mode,
        },
      },
    });

    let mergedCredentials: Record<string, string> = credentials || {};
    if (existing && existing.credentialsEncrypted) {
      const prev = existing.credentialsEncrypted as Record<string, string>;
      for (const [k, v] of Object.entries(mergedCredentials)) {
        if (typeof v === 'string' && v.includes('••••')) {
          mergedCredentials[k] = prev[k] || '';
        }
      }
      mergedCredentials = { ...prev, ...mergedCredentials };
    }

    const saved = await prisma.paymentProviderConfig.upsert({
      where: {
        organizationId_provider_mode: {
          organizationId: auth.organizationId,
          provider,
          mode,
        },
      },
      create: {
        organizationId: auth.organizationId,
        provider,
        mode,
        isEnabled,
        isDefault,
        credentialsEncrypted: mergedCredentials as unknown as Prisma.InputJsonValue,
        settingsJson: (settings ?? {}) as unknown as Prisma.InputJsonValue,
      },
      update: {
        isEnabled,
        isDefault,
        credentialsEncrypted: mergedCredentials as unknown as Prisma.InputJsonValue,
        settingsJson: (settings ?? {}) as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: saved.id,
        provider: saved.provider,
        mode: saved.mode,
        isEnabled: saved.isEnabled,
        isDefault: saved.isDefault,
      },
    });
  });
}
