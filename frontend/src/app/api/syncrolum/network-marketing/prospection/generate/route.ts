// V22 — Prospection IA : génération d'un script à partir d'un template
// et des variables utilisateur. Substitution déterministe serveur-side
// (placeholders {{prenom}}, {{secteur}}, {{pays}}, {{cta}}), zéro LLM
// externe, zéro exfiltration. Rate-limitée par org pour éviter l'abus.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { createLogger } from '@/lib/server/logger';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { jsonError, requireMlmUserAndOrg } from '../../_helpers';

const log = createLogger();

const bodySchema = z.object({
  templateId: z.string().min(1).max(200),
  variables: z.record(z.string().min(1).max(60), z.string().max(200)).default({}),
});

// Simple leaky-bucket in-process (per-org) : 60 générations / minute.
// Suffisant pour un premier ship, à migrer vers Upstash Redis (bucket
// partagé entre pods) quand le trafic le justifiera.
const inMemoryCounters = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;

function checkRateLimit(orgId: string): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const existing = inMemoryCounters.get(orgId);
  if (!existing || existing.resetAt < now) {
    inMemoryCounters.set(orgId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterMs: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterMs: existing.resetAt - now };
  }
  existing.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const rl = checkRateLimit(auth.organizationId);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: `Trop de générations. Réessayez dans ${Math.ceil(rl.retryAfterMs / 1000)} s.`,
        },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.retryAfterMs / 1000)) } },
      );
    }

    const raw = (await req.json().catch(() => ({}))) as unknown;
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 'Corps invalide.', 400);
    }

    const template = await prisma.mlmProspectionTemplate.findUnique({
      where: { id: parsed.data.templateId },
    });
    if (!template || !template.isActive) {
      return jsonError(
        'TEMPLATE_NOT_FOUND',
        'Ce template de prospection est introuvable ou désactivé.',
        404,
      );
    }

    // Substitution déterministe : chaque {{var}} remplacée par la valeur
    // fournie, ou par un placeholder lisible si absente. Pas d'exécution
    // de code, pas d'évaluation, pas de LLM — zéro surface d'injection.
    const placeholderList = Array.isArray(template.placeholders)
      ? (template.placeholders as unknown[]).filter((v): v is string => typeof v === 'string')
      : [];

    const vars = parsed.data.variables;
    const missing: string[] = [];
    let script = template.scriptBody;
    for (const key of placeholderList) {
      const value = vars[key];
      if (!value || !value.trim()) {
        missing.push(key);
        script = script.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), `[${key}]`);
      } else {
        script = script.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value.trim());
      }
    }

    log.info('prospection.generated', {
      templateCode: template.code,
      organizationId: auth.organizationId,
      missingCount: missing.length,
    });

    return NextResponse.json({
      ok: true,
      script,
      template: {
        code: template.code,
        title: template.title,
        channel: template.channel,
        segment: template.segment,
        painPoint: template.painPoint,
        scoreHint: template.scoreHint,
      },
      missingVariables: missing,
    });
  });
}
