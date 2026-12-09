// frontend/src/lib/server/observability/vercel-json-shape.test.ts — Phase 5 D-20
// + Volet 5 §F-S2 (activation des 6 crons orphelins).
//
// Tripwire: verifies vercel.json declares all 14 cron schedules with valid
// cron-format strings and paths that correspond to actual route.ts files.
// (8 Phase-5 canonical + 6 Volet 5 réactivés : automations-tick,
//  calendar-reminders, email-campaigns, social-listening, social-intelligence,
//  social-trends.)
//
// Depuis Volet 5 §F-S2, le test est symétrique : toute cron qui a un
// `route.ts` doit avoir une entrée vercel.json (et l'inverse). Supprimer
// un fichier `route.ts` ou en ajouter un sans schedule fait échouer CI —
// fini les crons morts en silence.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import fg from 'fast-glob';

// frontend/src/lib/server/observability/ → frontend/ is 4 levels up.
const here = dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = resolve(here, '../../../../');
const VERCEL_JSON = resolve(FRONTEND_ROOT, 'vercel.json');
const APP_API_CRON = resolve(FRONTEND_ROOT, 'src/app/api/cron');

const PATH_RE = /^\/api\/cron\/[a-z][a-z0-9-]*$/;
// Permissive cron-format: 5 fields, each containing only digits, *, /, ,, -, or whitespace
const SCHED_RE = /^[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+\s+[\d*/,-]+$/;

interface VercelConfig {
  crons?: Array<{ path: string; schedule: string }>;
}

describe('vercel.json schema (CRON-07, D-20)', () => {
  it('frontend/vercel.json exists', () => {
    expect(existsSync(VERCEL_JSON)).toBe(true);
  });

  it('declares exactly 16 cron schedules (V5 §F-S2 6 réactivés + §F-S4 outbox-dead-audit + V5.5 §F-C2 usage-pricing)', () => {
    if (!existsSync(VERCEL_JSON)) return; // skip silently when RED-by-design
    const cfg = JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) as VercelConfig;
    expect(cfg.crons).toBeDefined();
    expect(cfg.crons!.length).toBe(16);
  });

  it('every cron path matches /^\\/api\\/cron\\/[a-z-]+$/ and schedule is valid 5-field cron', () => {
    if (!existsSync(VERCEL_JSON)) return;
    const cfg = JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) as VercelConfig;
    for (const c of cfg.crons ?? []) {
      expect(c.path).toMatch(PATH_RE);
      expect(c.schedule).toMatch(SCHED_RE);
    }
  });

  it('every cron path corresponds to an existing app/api/cron/<name>/route.ts file', async () => {
    if (!existsSync(VERCEL_JSON)) return;
    const cfg = JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) as VercelConfig;
    const routeFiles = await fg('*/route.ts', { cwd: APP_API_CRON, onlyFiles: true });
    const routeNames = new Set(routeFiles.map((f) => f.split('/')[0]));
    for (const c of cfg.crons ?? []) {
      const name = c.path.replace('/api/cron/', '');
      expect(
        routeNames.has(name),
        `vercel.json declares /api/cron/${name} but no route.ts found`,
      ).toBe(true);
    }
  });

  it('declares schedules for the 16 canonical crons (Phase 5 + V5 §F-S2 + §F-S4 + V5.5 §F-C2)', () => {
    if (!existsSync(VERCEL_JSON)) return;
    const cfg = JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) as VercelConfig;
    const paths = (cfg.crons ?? []).map((c) => c.path).sort();
    expect(paths).toEqual([
      '/api/cron/automations-drain',
      '/api/cron/automations-tick',
      '/api/cron/calendar-reminders',
      '/api/cron/email-campaigns',
      '/api/cron/email-job-purge',
      '/api/cron/email-queue-drain',
      '/api/cron/order-expiration',
      '/api/cron/outbox-dead-audit',
      '/api/cron/outbox-drain',
      '/api/cron/social-intelligence',
      '/api/cron/social-listening',
      '/api/cron/social-publish-drain',
      '/api/cron/social-trends',
      '/api/cron/usage-pricing',
      '/api/cron/verification-cleanup',
      '/api/cron/webhook-log-purge',
    ]);
  });

  // V5 §F-S2 — pas de route orpheline (fichier sur disque sans schedule).
  it('every app/api/cron/<name>/route.ts has a matching entry in vercel.json', async () => {
    if (!existsSync(VERCEL_JSON)) return;
    const cfg = JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) as VercelConfig;
    const scheduled = new Set((cfg.crons ?? []).map((c) => c.path));
    const routeFiles = await fg('*/route.ts', { cwd: APP_API_CRON, onlyFiles: true });
    for (const f of routeFiles) {
      const name = f.split('/')[0];
      const path = `/api/cron/${name}`;
      expect(
        scheduled.has(path),
        `Cron route ${path}/route.ts exists mais n'est pas déclaré dans vercel.json — V5 §F-S2 interdit les crons orphelins. Ajoute une entrée dans frontend/vercel.json ou supprime le fichier.`,
      ).toBe(true);
    }
  });
});
