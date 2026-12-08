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
