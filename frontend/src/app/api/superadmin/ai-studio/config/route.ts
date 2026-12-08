// GET, PATCH /api/superadmin/ai-studio/config
/* eslint-disable @typescript-eslint/no-explicit-any -- Prisma Json columns typed as any in generated client. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSuperadmin } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { prisma } from '@/lib/server/prisma';
import { getOrCreateGlobalConfig } from '@/lib/ai-studio/governance/quota-enforcer';
import {
  encryptProviderKey,
  decryptProviderKey,
  maskProviderKey,
} from '@/lib/ai-studio/governance/crypto';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const config = await getOrCreateGlobalConfig();

    // Décrypter et masquer les clés stockées
    let storedKeys: Record<string, string> = {};
    if (config.encryptedProviderKeys) {
      try {
        const rawJson = decryptProviderKey(config.encryptedProviderKeys);
        if (rawJson) storedKeys = JSON.parse(rawJson);
      } catch {
        storedKeys = {};
      }
    }

    const maskedKeys: Record<string, string> = {};
    const hasKeys: Record<string, boolean> = {};

    for (const provider of ['OPENROUTER', 'GEMINI', 'ANTHROPIC', 'OPENAI']) {
      const key = storedKeys[provider];
      hasKeys[provider] = Boolean(key && key.length > 5);
      maskedKeys[provider] = key ? maskProviderKey(key) : '';
    }

    return NextResponse.json({
      config: {
        id: config.id,
        isEnabled: config.isEnabled,
        defaultProvider: config.defaultProvider,
        defaultModel: config.defaultModel,
        providersConfig: config.providersConfigJson,
        resourceLimits: config.resourceLimitsJson,
        maskedKeys,
        hasKeys,
        updatedAt: config.updatedAt.toISOString(),
      },
    });
  });
}

const UpdateConfigSchema = z.object({
  isEnabled: z.boolean().optional(),
  defaultProvider: z.string().min(1).optional(),
  defaultModel: z.string().min(1).optional(),
  providersConfig: z.record(z.string(), z.unknown()).optional(),
  resourceLimits: z.record(z.string(), z.unknown()).optional(),
  providerKeys: z.record(z.string(), z.string()).optional(),
});

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Fix E-03b : CSRF double-submit obligatoire sur mutation superadmin.
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de configuration invalides', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const currentConfig = await getOrCreateGlobalConfig();

    // Gestion du chiffrement des nouvelles clés API
    let storedKeys: Record<string, string> = {};
    if (currentConfig.encryptedProviderKeys) {
      try {
        const rawJson = decryptProviderKey(currentConfig.encryptedProviderKeys);
        if (rawJson) storedKeys = JSON.parse(rawJson);
      } catch {
        storedKeys = {};
      }
    }

    if (parsed.data.providerKeys) {
      for (const [provider, keyVal] of Object.entries(parsed.data.providerKeys)) {
        if (keyVal && !keyVal.includes('••••')) {
          storedKeys[provider.toUpperCase()] = keyVal.trim();
        }
      }
    }

    const encryptedKeys = encryptProviderKey(JSON.stringify(storedKeys));

    const updated = await prisma.aIStudioGlobalConfig.update({
      where: { id: currentConfig.id },
      data: {
        ...(parsed.data.isEnabled !== undefined ? { isEnabled: parsed.data.isEnabled } : {}),
        ...(parsed.data.defaultProvider ? { defaultProvider: parsed.data.defaultProvider } : {}),
        ...(parsed.data.defaultModel ? { defaultModel: parsed.data.defaultModel } : {}),
        ...(parsed.data.providersConfig
          ? { providersConfigJson: parsed.data.providersConfig as any }
          : {}),
        ...(parsed.data.resourceLimits
          ? { resourceLimitsJson: parsed.data.resourceLimits as any }
          : {}),
        encryptedProviderKeys: encryptedKeys,
        updatedByUserId: auth.user.sub,
      },
    });

    return NextResponse.json({
      success: true,
      config: {
        id: updated.id,
        isEnabled: updated.isEnabled,
        defaultProvider: updated.defaultProvider,
        defaultModel: updated.defaultModel,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  });
}
