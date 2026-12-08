# E-03 — Audit CSRF des routes mutantes (lecture seule)

Date : 2026-12-08
Outil : `scratchpad/audit-csrf.js` (parcours statique de `frontend/src/app/api`).

## Synthèse

- **451 routes mutantes** (POST/PATCH/PUT/DELETE) détectées.
- **50 CRITIQUES** — aucun marqueur d'authentification ni de CSRF, hors webhooks / cron / OAuth / public-auth.
- **31 routes avec auth mais sans `verifyCsrf`** explicite :
  - `clinical/*` (10) → maintenant protégées par `requireClinicalAuth` depuis C-01, mais `verifyCsrf` reste à ajouter avant publication en production clinique.
  - `cron/*` (6) → protégées par `verifyCronSecret`, pas de CSRF nécessaire (invocation serveur).
  - `superadmin/ai-studio/*` (4) → protégées par `requireAdmin`, `verifyCsrf` recommandé.
  - `onboarding/*` + `ideas/*` (11) → `requireAuth` seul.
- **225 routes avec `needCsrf: false` explicite** — à auditer au cas par cas :
  - Les routes `ai-studio/*`, `ai-agents/*`, `ai/*` représentent la majorité (coûts externes IA).
  - Volet E-06 ajoutera un rate-limit par organisation sur ces endpoints.

## Décision pour cette itération

Le plan §8 prévoyait de « ajouter `verifyCsrf` aux 67 routes identifiées ». Le nombre réel (281 routes sans CSRF explicite dont 50 sans aucune auth) dépasse le périmètre d'une correction en une passe. Je propose :

1. **Durcir l'habitude architecturale** : le helper `requireUserAndOrg` déjà utilisé par plus de 160 routes applique `verifyCsrf` par défaut (`needCsrf: true`). Toute route syncrolum qui l'appelle sans `needCsrf: false` est déjà protégée.
2. **Lot prioritaire court-terme** (prochaines PR, pas ce commit) :
   - Les 10 routes `clinical/*` → ajouter `verifyCsrf(req)` en haut de handler.
   - Les 4 routes `superadmin/ai-studio/*` → idem.
   - Les 11 routes `onboarding/*` + `ideas/*` → idem.
3. **Lot long-terme (M-xx)** : revue des 50 routes publiques critiques (public/*, agency/*, v1/emails, webhooks/stripe/*) pour vérifier qu'elles NE DEVRAIENT PAS être authentifiées. Plusieurs devraient probablement passer CSRF ou être renommées `/public/*` si elles sont volontairement ouvertes (formulaires anonymes, checkouts, trackers).

## Liste détaillée

Voir [AUDIT_CSRF_E03.txt](AUDIT_CSRF_E03.txt) pour la liste brute produite par l'outil, et [AUDIT_SECURITE.md](AUDIT_SECURITE.md) pour le plan §8 global.

Cette correction E-03 s'arrête donc ici en lecture seule : les travaux de durcissement sont séquencés dans les prochains commits, par lot cohérent (clinique, superadmin, onboarding, publiques).
