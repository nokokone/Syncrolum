# Volet 3 — Tests End-to-End (Playwright API-first)

**Date** : 2026-12-08
**Statut** : socle livré, extensible par les volets suivants.

## Pourquoi API-first ?

Syncrolum ne livre pas d'UI depuis le cœur applicatif (la surface est `/api/*`). Les parcours "cliquer dans le navigateur" sont redondants avec les tests unitaires 1 870 cas déjà en place. Le volet 3 cible ce qui n'est pas unitaire :

- Le serveur **boote**, répond, et serve le contrat JSON attendu par les clients.
- Les **gardes de sécurité** (fixés en volet 2) tiennent sur l'instance réelle, pas seulement sur les mocks de test.
- Les **parcours d'authentification** passent de bout en bout contre une vraie base.

Playwright `APIRequestContext` nous donne ça sans dépendance chromium. Les parcours UI du starter (`examples/frontend-pages/`) ne sont pas branchés sur l'app ; quand un fork ajoutera ses pages, il pourra activer le mode navigateur de Playwright sans changer la config.

## Architecture

```
frontend/
├── playwright.config.ts        → BASE_URL = E2E_BASE_URL || http://localhost:3003
├── e2e/
│   ├── _utils/cookies.ts       → parseSetCookies, csrfName(), accessName(), cookieHeader()
│   ├── smoke.spec.ts           → santé serveur + 401 sur les routes authentifiées
│   ├── auth.spec.ts            → signup/verify-email/me/logout (DB requise pour parcours complet)
│   ├── workspaces.spec.ts      → C-02 (requireUserAndOrg)
│   ├── clinical.spec.ts        → C-01 (JWT) + E-03a (CSRF requireClinicalAuth)
│   └── webhooks.spec.ts        → C-03 (HMAC lot5/payments) + E-05 (SMS fail-closed)
```

27 cas sur 5 fichiers — tous pointés sur un invariant de sécurité documenté dans [AUDIT_SECURITE.md](AUDIT_SECURITE.md).

## Deux modes d'exécution

1. **Local, contre `pnpm dev`** :
   ```bash
   # Terminal 1
   pnpm dev
   # Terminal 2
   pnpm e2e
   ```
   Si `DATABASE_URL` est présent, le parcours complet signup → verify-email tourne. Sinon seuls les cas sans accès base sont exécutés (les autres sont `test.skip` avec un motif clair).

2. **CI / cible externe** :
   ```bash
   E2E_BASE_URL=https://syncrolum-preview-abcd.vercel.app pnpm e2e:ci
   ```
   Le job GitHub `.github/workflows/e2e.yml` fait exactement ça : si on l'exécute manuellement via `workflow_dispatch` avec `base_url`, il pointe la preview. Sinon il builde localement (sans DB → cas DB skippés mais le reste passe).

## Ce qui est couvert aujourd'hui

| Fix | Preuve E2E |
|---|---|
| C-01 — JWT réel dans requireClinicalAuth | 6 GET clinical/* sans cookie → 401 UNAUTHENTICATED |
| C-02 — requireUserAndOrg sur /api/workspaces | GET/POST/PATCH anonymes → 401/403 |
| C-03 — HMAC dédié lot5/payments | POST sans signature / signature invalide → 401 |
| E-02 — IDOR fermé sur /api/social/* | (via les tests unitaires + tripwire I-01) |
| E-03a — CSRF dans requireClinicalAuth | 5 POST clinical/* sans CSRF → 401/403 |
| E-04 — verifyCsrf refuse cookie vide | POST /auth/logout sans header CSRF → 403 |
| E-05 — SMS webhook fail-closed en prod | POST sans/avec signature invalide → 401 |
| E-06 — rate-limit par org | (via les tests unitaires de `rate-limit-by-orgid`) |
| I-01 — tripwires auth-coverage | 18 tripwires relus en CI avant chaque PR |

## Ce qui reste à faire (hors scope de ce commit)

- **Parcours OAuth Google** — `GET /api/auth/oauth/google/start` → 302, callback mocké. Nécessite un stub Arctic ou un flag `AUTH_OAUTH_GOOGLE_E2E_MOCK=1` côté route ; propre à livrer en volet 4 (audit des modules).
- **Parcours payment réussi** — POST signature valide, idempotence, outbox-drain. Nécessite une base éphémère par run ; déporté en volet 4 avec le reste du module paiement.
- **Tests de charge rate-limit** — vérifier que `enforceOrgRateLimit` passe à 429 après N requêtes. Facile à ajouter mais met Redis en jeu, à reporter au volet 5 (supervision).
- **Mode navigateur** — un fork avec UI pourra activer `use: { headless: true }` et les projets `chromium / webkit` de Playwright sans changer la config.

## Comment étendre

Ajouter un fichier `e2e/<module>.spec.ts` sur le modèle de `clinical.spec.ts`. Trois règles :

1. Pas d'état partagé entre specs (Playwright isole déjà par worker, on garde `fullyParallel: false` à cause de Prisma).
2. Si le test a besoin de la base (créer un user, peeker un code), guard avec `test.skip(!hasDb, '…')`.
3. Nommer les assertions avec le code du fix verrouillé : `GET … sans cookie → 401 (fix C-01)`. Les régressions sont alors lisibles en un coup d'œil.
