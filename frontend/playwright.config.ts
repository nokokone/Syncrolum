// Volet 3 — Configuration Playwright pour les tests E2E API-first de
// Syncrolum. L'application ne livre pas d'UI (frontend headless) : on
// cible donc le contrat JSON `/api/*` plutôt qu'un navigateur complet.
// Les tests tournent par défaut contre `pnpm dev` (port 3003), ou contre
// la variable d'environnement E2E_BASE_URL (preview Vercel, staging,
// production du jour). Un seul outil, deux modes.
import { defineConfig } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3003';
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // Prisma + DB partagée : on garde linéaire
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  workers: 1,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: {
      // Marque les requêtes E2E dans les logs applicatifs.
      'x-e2e-run': '1',
    },
    trace: CI ? 'on-first-retry' : 'retain-on-failure',
  },
  // Pas de webServer auto : on compte sur l'utilisateur (ou le job CI)
  // pour démarrer le serveur. Laisser Playwright gérer `next dev` ici
  // masque les erreurs de démarrage et bloque la compilation initiale.
});
