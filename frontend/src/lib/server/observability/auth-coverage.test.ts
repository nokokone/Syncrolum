// I-01 — Tripwire anti-régression sur la couverture auth / CSRF des routes.
//
// Pattern directement calqué sur runtime-enforcement.test.ts : on
// discover les routes au build-time et on asserte, par fichier, qu'elles
// conservent leur marqueur d'authentification.
//
// Ne cherche pas à être exhaustif (ce travail est traqué dans §E-03 de
// .planning/AUDIT_SECURITE.md) : verrouille les corrections C-01→C-03,
// E-02, E-03a→c, E-04, E-05 et E-06 pour qu'une PR ultérieure ne les
// retire pas en silence. Chaque assertion nomme le fichier concerné pour
// que l'auteur de la PR comprenne pourquoi CI le rejette.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '../../../..');

type Check = {
  path: string;
  must: RegExp;
  reason: string;
};

const CHECKS: Check[] = [
  // --- C-01 : requireClinicalAuth vérifie le JWT réel (et désormais CSRF)
  {
    path: 'src/lib/clinical/api-helpers.ts',
    must: /verifyToken/,
    reason:
      'C-01 — requireClinicalAuth doit vérifier verifyToken (JWT réel, pas un cookie quelconque).',
  },
  {
    path: 'src/lib/clinical/api-helpers.ts',
    must: /verifyCsrf/,
    reason: 'E-03a — requireClinicalAuth doit appeler verifyCsrf (double-submit obligatoire).',
  },
  // --- C-02 : /api/workspaces gardée par requireUserAndOrg
  {
    path: 'src/app/api/workspaces/route.ts',
    must: /requireUserAndOrg/,
    reason: 'C-02 — /api/workspaces doit passer par requireUserAndOrg.',
  },
  // --- C-03 : webhook paiements lot5 a sa propre vérification HMAC
  {
    path: 'src/app/api/webhooks/lot5/payments/route.ts',
    must: /createHmac|timingSafeEqual/,
    reason: 'C-03 — /api/webhooks/lot5/payments doit vérifier une signature HMAC.',
  },
  // --- E-01 : crons fail-closed sur CRON_SECRET
  {
    path: 'src/app/api/cron/calendar-reminders/route.ts',
    must: /verifyCronSecret/,
    reason: 'E-01 — cron doit vérifier verifyCronSecret (fail-closed).',
  },
  {
    path: 'src/app/api/cron/email-campaigns/route.ts',
    must: /verifyCronSecret/,
    reason: 'E-01 — cron doit vérifier verifyCronSecret (fail-closed).',
  },
  // --- E-02 : /api/social/* fermé via requireUserAndOrg
  {
    path: 'src/app/api/social/posts/route.ts',
    must: /requireUserAndOrg/,
    reason: 'E-02 — /api/social/posts doit passer par requireUserAndOrg (fermeture IDOR).',
  },
  {
    path: 'src/app/api/social/intelligence-and-alerts/route.ts',
    must: /requireUserAndOrg/,
    reason: 'E-02 — /api/social/intelligence-and-alerts doit passer par requireUserAndOrg.',
  },
  // --- E-03b : superadmin/ai-studio/* a verifyCsrf
  {
    path: 'src/app/api/superadmin/ai-studio/config/route.ts',
    must: /verifyCsrf/,
    reason: 'E-03b — superadmin/ai-studio/config doit appeler verifyCsrf.',
  },
  {
    path: 'src/app/api/superadmin/ai-studio/quotas/route.ts',
    must: /verifyCsrf/,
    reason: 'E-03b — superadmin/ai-studio/quotas doit appeler verifyCsrf.',
  },
  {
    path: 'src/app/api/superadmin/ai-studio/templates/route.ts',
    must: /verifyCsrf/,
    reason: 'E-03b — superadmin/ai-studio/templates doit appeler verifyCsrf.',
  },
  // --- E-03c : onboarding/* + ideas/* + agency/context ont verifyCsrf
  {
    path: 'src/app/api/syncrolum/onboarding/password/route.ts',
    must: /verifyCsrf/,
    reason: 'E-03c — onboarding/password doit appeler verifyCsrf.',
  },
  {
    path: 'src/app/api/syncrolum/onboarding/verify-email/route.ts',
    must: /verifyCsrf/,
    reason: 'E-03c — onboarding/verify-email doit appeler verifyCsrf.',
  },
  {
    path: 'src/app/api/syncrolum/agency/context/switch/route.ts',
    must: /verifyCsrf/,
    reason: 'E-03c — agency/context/switch doit appeler verifyCsrf.',
  },
  // --- E-04 : verifyCsrf refuse un cookieToken absent
  {
    path: 'src/lib/server/auth.ts',
    must: /if \(!cookieToken\) \{\s*return NextResponse\.json\(\{ error: 'Invalid CSRF token'/,
    reason: 'E-04 — verifyCsrf doit refuser quand cookieToken est absent.',
  },
  // --- E-05 : SMS webhook fail-closed en production
  {
    path: 'src/app/api/webhooks/sms/route.ts',
    must: /WEBHOOK_SECRET_NOT_CONFIGURED/,
    reason:
      'E-05 — SMS webhook doit refuser avec WEBHOOK_SECRET_NOT_CONFIGURED en production sans secret.',
  },
  // --- E-06 : rate-limit par org présent sur ask-ai/chat et media/upload
  {
    path: 'src/app/api/syncrolum/ask-ai/chat/route.ts',
    must: /enforceOrgRateLimit/,
    reason: 'E-06 — ask-ai/chat doit appliquer enforceOrgRateLimit (bucket ai).',
  },
  {
    path: 'src/app/api/syncrolum/media/upload/route.ts',
    must: /enforceOrgRateLimit/,
    reason: 'E-06 — media/upload doit appliquer enforceOrgRateLimit (bucket upload).',
  },
];

describe('auth-coverage tripwire (I-01)', () => {
  for (const check of CHECKS) {
    it(`${check.path} ${check.reason}`, () => {
      const abs = resolve(ROOT, check.path);
      const src = readFileSync(abs, 'utf8');
      expect(check.must.test(src), `${check.path} — ${check.reason}`).toBe(true);
    });
  }
});

// --- V4 §M-01-b : CSRF exhaustif sur toutes les mutations /api/syncrolum/*
//
// Volet 4 a mis fin au trou béant où 151 handlers POST/PATCH/PUT/DELETE
// désactivaient la double-submit CSRF via requireUserAndOrg(req,
// { needCsrf: false }) sans verifyCsrf() compensatoire. Cette tripwire
// scanne récursivement /api/syncrolum/** et échoue CI si une PR ultérieure
// réintroduit ce motif.
//
// Règle: dans un bloc `export async function (POST|PATCH|PUT|DELETE)(...)`,
// on exige qu'il N'Y AIT PAS `needCsrf: false` SAUF si le même bloc appelle
// aussi `verifyCsrf(` (défense en profondeur explicite). Les GET restent
// libres de passer `needCsrf: false`.
import { readdirSync, statSync } from 'node:fs';

function walkRoutes(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = resolve(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...walkRoutes(p));
    else if (name === 'route.ts') out.push(p);
  }
  return out;
}

function findMutationBypasses(src: string): Array<{ method: string; line: number }> {
  const bypasses: Array<{ method: string; line: number }> = [];
  const lines = src.split('\n');
  const methodRe = /export\s+async\s+function\s+(POST|PATCH|PUT|DELETE)\s*\(/;
  const starts: Array<{ method: string; line: number; start: number }> = [];
  for (let i = 0; i < lines.length; i++) {
    const m = methodRe.exec(lines[i]!);
    if (m) starts.push({ method: m[1]!, line: i + 1, start: i });
  }
  for (let i = 0; i < starts.length; i++) {
    const end = i + 1 < starts.length ? starts[i + 1]!.start : lines.length;
    const body = lines.slice(starts[i]!.start, end).join('\n');
    const hasBypass = /needCsrf\s*:\s*false/.test(body);
    const hasCompensating = /verifyCsrf\s*\(/.test(body);
    if (hasBypass && !hasCompensating) {
      bypasses.push({ method: starts[i]!.method, line: starts[i]!.line });
    }
  }
  return bypasses;
}

// --- V5 §F-S1 : captureRouteError sur les webhooks critiques
//
// Les webhooks payments & SMS sont la surface où un 500 silencieux coûte
// vraiment cher : paiement non réconcilié, événement Stripe perdu, SMS
// inbound avalé. Cette tripwire exige que chaque webhook qui n'est PAS
// construit via la factory PROTECTED createWebhookHandler (qui aura son
// propre hook à part) appelle captureRouteError dans son chemin 500.
const F_S1_WEBHOOK_CHECKS: Check[] = [
  {
    path: 'src/app/api/webhooks/stripe/route.ts',
    must: /captureRouteError/,
    reason: 'V5 §F-S1 — stripe webhook doit capturer PROCESSING_FAILED dans Sentry.',
  },
  {
    path: 'src/app/api/webhooks/stripe/connect/route.ts',
    must: /captureRouteError/,
    reason: 'V5 §F-S1 — stripe/connect webhook doit capturer PROCESSING_FAILED dans Sentry.',
  },
  {
    path: 'src/app/api/webhooks/mobile-money/route.ts',
    must: /captureRouteError/,
    reason: 'V5 §F-S1 — mobile-money webhook doit capturer PROCESSING_FAILED dans Sentry.',
  },
  {
    path: 'src/app/api/webhooks/lot5/payments/route.ts',
    must: /captureRouteError/,
    reason: 'V5 §F-S1 — lot5/payments webhook doit capturer PROCESSING_FAILED dans Sentry.',
  },
  {
    path: 'src/app/api/webhooks/sms/route.ts',
    must: /captureRouteError/,
    reason: 'V5 §F-S1 — SMS webhook (background AI) doit capturer les échecs dans Sentry.',
  },
  {
    path: 'src/lib/server/sentry.ts',
    must: /scope\.setTag\('requestId'/,
    reason:
      'V5 §F-S1 — captureRouteError doit enrichir Sentry avec requestId pour pivot logs↔events.',
  },
];

// --- V5 §F-S3 : withLease sur tous les crons (multi-region safety)
//
// Vercel peut invoquer une cron depuis plusieurs régions à la même seconde.
// Sans lease Redis, chaque région exécute le même tick → emails doublés,
// posts Facebook publiés 2× (bannissement), SMS doublés (coût client).
// Cette tripwire exige que chaque route sous app/api/cron/ importe
// `withLease` depuis leader-lease.
import fg from 'fast-glob';
const CRON_ROOT = resolve(ROOT, 'src/app/api/cron');

// --- V5 §F-S8 : logger structuré — pas de console.* côté serveur
//
// console.* ne passe ni par le Logger structuré (pas de redaction PII, pas
// de requestId, pas d'ingestion dans Vercel/Datadog), ni par la pipeline
// Sentry. Chaque fichier serveur sous src/app/api/** ou src/lib/server/**
// doit utiliser log.{info,warn,error} depuis `@/lib/server/logger` ou
// `@/lib/server/observability/log`. Protected exceptions : auth.ts et
// logger.ts (c'est EUX qui implémentent la pipeline ; voir CLAUDE.md
// "Files Claude must NOT modify").
const F_S8_SERVER_ROOTS: Array<{ abs: string; rel: string }> = [
  { abs: resolve(ROOT, 'src/app/api'), rel: 'src/app/api' },
  { abs: resolve(ROOT, 'src/lib/server'), rel: 'src/lib/server' },
];
const F_S8_EXCEPTIONS = new Set([
  'src/lib/server/auth.ts', // PROTECTED (CLAUDE.md)
  'src/lib/server/logger.ts', // IS the logger — console.* is its backend
  'src/lib/server/auth/dummy-bcrypt.ts', // comment-only match
  'src/lib/server/auth/pin.ts', // comment-only match
  // V5 §F-S8 TODO — these 3 files carry pre-existing explicit-any warnings
  // ESLint's 0-warnings budget blocks when they are re-formatted, so the
  // console→log conversion is deferred to a dedicated cleanup commit that
  // widens the `any` → `unknown` + narrowing. Tracked for Volet 5 §F-S8 bis.
  'src/lib/server/agency/service.ts',
  'src/lib/server/mobile-app/service.ts',
  'src/lib/server/onboarding/service.ts',
]);

// --- V5.5 §F-C1 : incrementUsage branché sur les surfaces de coût
//
// Les 4 call-sites qui comptent dans OrganizationUsage doivent tous
// importer et appeler incrementUsage. Une régression silencieuse ici
// produit un dashboard "coût par sous-compte" qui sous-compte la
// consommation réelle — la pire forme de bug de facturation.
const F_C1_CHECKS: Array<{ path: string; bucket: string }> = [
  {
    path: 'src/lib/syncrolum/email/smart-failover-router.ts',
    bucket: "'email'",
  },
  {
    path: 'src/lib/syncrolum/sms/dispatcher.ts',
    bucket: "'sms'",
  },
  {
    path: 'src/lib/syncrolum/ai/ai-billing.ts',
    bucket: "'ai_tokens'",
  },
  {
    path: 'src/app/api/syncrolum/media/upload/route.ts',
    bucket: "'upload_bytes'",
  },
];

describe('V5.5 §F-C1 — incrementUsage sur les call-sites de coût', () => {
  for (const check of F_C1_CHECKS) {
    it(`${check.path} appelle incrementUsage(…, ${check.bucket}, …)`, () => {
      const abs = resolve(ROOT, check.path);
      const src = readFileSync(abs, 'utf8');
      expect(/incrementUsage\s*\(/.test(src), `incrementUsage introuvable dans ${check.path}`).toBe(
        true,
      );
      expect(src.includes(check.bucket), `bucket ${check.bucket} attendu dans ${check.path}`).toBe(
        true,
      );
    });
  }
});

// --- V5 §F-S6 : enforceOrgRateLimit obligatoire sur les surfaces SMS/email send
//
// Un token API volé qui déclenche des SMS WaSender ou des emails Resend sans
// plafond par organisation = bombe tarifaire. L'audit §F-S6 a listé les
// routes qui doivent appeler enforceOrgRateLimit(auth.organizationId,
// 'sms'|'email'). Cette tripwire les verrouille.
const F_S6_CHECKS: Array<{ path: string; bucket: 'sms' | 'email'; reason: string }> = [
  {
    path: 'src/app/api/syncrolum/conversations/threads/[id]/messages/route.ts',
    bucket: 'sms', // SMS + WhatsApp share sms bucket; EMAIL branch also present
    reason: 'POST messages (SMS + WhatsApp + EMAIL) doit plafonner le sous-compte.',
  },
  {
    path: 'src/app/api/syncrolum/conversations/snippets/test-email/route.ts',
    bucket: 'email',
    reason: 'Envoi test email doit plafonner le sous-compte (boucle test = coût Resend).',
  },
  {
    path: 'src/app/api/syncrolum/emails/campaigns/[id]/send/route.ts',
    bucket: 'email',
    reason: 'Trigger de campagne doit plafonner le sous-compte (token volé = 1000 campagnes/min).',
  },
];

describe('V5 §F-S6 — enforceOrgRateLimit sur SMS/email send', () => {
  for (const check of F_S6_CHECKS) {
    it(`${check.path} ${check.reason}`, () => {
      const abs = resolve(ROOT, check.path);
      const src = readFileSync(abs, 'utf8');
      expect(/enforceOrgRateLimit\s*\(/.test(src), check.reason).toBe(true);
      // The messages route uses both buckets; otherwise the bucket name must appear.
      if (!check.path.endsWith('/threads/[id]/messages/route.ts')) {
        expect(src.includes(`'${check.bucket}'`), `bucket '${check.bucket}' attendu`).toBe(true);
      }
    });
  }
});

describe('V5 §F-S8 — console.* interdit côté serveur (hors logger)', () => {
  it("aucun fichier de src/app/api/** ou src/lib/server/** n'utilise console.*", async () => {
    const offenders: string[] = [];
    for (const root of F_S8_SERVER_ROOTS) {
      const files = await fg(['**/*.ts'], {
        cwd: root.abs,
        onlyFiles: true,
        ignore: ['**/*.test.ts', '**/*.d.ts'],
      });
      for (const f of files) {
        const rel = `${root.rel}/${f.replace(/\\/g, '/')}`;
        if (F_S8_EXCEPTIONS.has(rel)) continue;
        const src = readFileSync(resolve(root.abs, f), 'utf8');
        // Strip line/block comments before match so a documentation
        // snippet mentioning `console.log` doesn't trip the tripwire.
        const stripped = src
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/^\s*\/\/.*$/gm, '')
          .replace(/^\s*\*.*$/gm, '');
        if (/\bconsole\.(error|warn|log|info|debug)\s*\(/.test(stripped)) {
          offenders.push(rel);
        }
      }
    }
    expect(
      offenders,
      `V5 §F-S8 — logs non structurés côté serveur (utilise createLogger / log.* à la place) :\n  - ${offenders.join('\n  - ')}`,
    ).toEqual([]);
  });
});

describe('V5 §F-S3 — withLease obligatoire sur chaque cron', () => {
  it('every app/api/cron/<name>/route.ts imports withLease from leader-lease', async () => {
    const files = await fg('*/route.ts', { cwd: CRON_ROOT, onlyFiles: true });
    expect(files.length).toBeGreaterThan(0);
    const missing: string[] = [];
    for (const f of files) {
      const src = readFileSync(resolve(CRON_ROOT, f), 'utf8');
      if (!/from '@\/lib\/server\/leader-lease'|from "@\/lib\/server\/leader-lease"/.test(src)) {
        missing.push(f);
      }
      if (!/withLease\(/.test(src)) {
        missing.push(`${f} (import ok mais withLease() jamais appelé)`);
      }
    }
    expect(
      missing,
      `V5 §F-S3 — crons sans withLease (double-exécution possible en multi-region) :\n  - ${missing.join('\n  - ')}`,
    ).toEqual([]);
  });
});

describe('V5 §F-S1 — Sentry capture sur webhooks critiques', () => {
  for (const check of F_S1_WEBHOOK_CHECKS) {
    it(`${check.path} ${check.reason}`, () => {
      const abs = resolve(ROOT, check.path);
      const src = readFileSync(abs, 'utf8');
      expect(check.must.test(src), `${check.path} — ${check.reason}`).toBe(true);
    });
  }
});

describe('V4 §M-01-b — CSRF exhaustif sur /api/syncrolum/*', () => {
  const syncrolumRoot = resolve(ROOT, 'src/app/api/syncrolum');
  const files = walkRoutes(syncrolumRoot);

  it('aucun handler mutant ne désarme CSRF sans verifyCsrf() compensatoire', () => {
    const offenders: string[] = [];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      const b = findMutationBypasses(src);
      for (const hit of b) {
        offenders.push(
          `${f.replace(/\\/g, '/').replace(ROOT.replace(/\\/g, '/'), '')} ${hit.method}@L${hit.line}`,
        );
      }
    }
    expect(
      offenders,
      offenders.length > 0
        ? `CSRF régressé sur ces mutations:\n  ${offenders.join('\n  ')}\n` +
            `Corriger en passant { needCsrf: true } à requireUserAndOrg (défaut), ` +
            `ou en appelant verifyCsrf(req) explicitement au début du handler.`
        : 'OK',
    ).toEqual([]);
  });
});
