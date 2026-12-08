# VOLET 4 — Audit fonctionnel des modules

> Scope: toute la surface `/api/syncrolum/*` (93 domaines, 570 fichiers `route.ts`, 936 handlers). Les surfaces globales (`/api/admin`, `/api/superadmin`, `/api/auth`, `/api/cron`, `/api/webhooks`, `/api/lot5`, `/api/workspaces`) ont été auditées au volet 2 — on ne les repasse pas ici.
>
> Méthodologie: scanner statique + revue manuelle des findings à sévérité haute (voir §Méthode). Lecture seule : aucune ligne de code applicatif n'a été modifiée dans ce volet avant ce rapport.

## TL;DR

**Un unique finding dominant (CSRF-M1) absorbe tout le reste des priorités.** 151 handlers de mutation (`POST / PATCH / PUT / DELETE`) dans `/api/syncrolum/*` désactivent explicitement la double-submit CSRF via `requireUserAndOrg(req, { needCsrf: false })` sans appel compensatoire à `verifyCsrf(req)`. Le défaut de l'helper (`needCsrf = true`) a été volontairement contourné et jamais ré-armé. L'invariant `CLAUDE.md` « All mutating endpoints require the x-csrf-token header » est violé à l'échelle du SaaS : facturation, memberships, settings, AI Studio, emails, funnels, conversations, social, agency.

Autres findings : 4 FP sur FINDMANY_NO_TENANT (scanner trop court), 1 M réel (payment-links PATCH sans Zod sur `title`), 1 info-leak L (public calendars expose `assignedToUserId`), 150+ L cosmétiques (pagination manquante sur listings bornés à 200).

**Recommandation**: Volet 4 → une seule vague de remédiation M-01 (ré-armer CSRF partout), puis petits nettoyages ciblés M-02/L-01, puis clôture.

---

## Méthode

1. **Inventaire** — walk `src/app/api/` → 570 `route.ts`, 936 handlers exports, 93 domaines (dont 73 sous `syncrolum/`).
2. **Scanner v3** — 6 anti-patterns (FINDMANY_NO_TENANT ± 40 lignes, JSON_NO_ZOD, PRISMA_RAW, MISSING_PAGINATION, FOREACH_IO, DELETEMANY_NO_TENANT). Exclusion : surfaces GLOBAL_DOMAINS.
3. **Scanner CSRF dédié** — détecte `needCsrf: false` sur mutations + absence de `verifyCsrf()` compensatoire (± 60 lignes).
4. **Vérification manuelle** des 9 findings H candidats + sondages aléatoires sur les M.

Scripts: `scratchpad/inventory.js`, `scratchpad/audit-modules.js` (v3), `scratchpad/scan-csrf.js`, `scratchpad/scan-csrf2.js`.

---

## P0 / M-01 — CSRF désarmé sur 151 mutations syncrolum (BLOQUANT)

### Constat

Dans `frontend/src/app/api/syncrolum/_helpers.ts:59`, l'helper `requireUserAndOrg` accepte `{ needCsrf?: boolean }` avec un défaut sain (`true`). Mais **151 handlers de mutation** passent explicitement `needCsrf: false` **sans** appeler `verifyCsrf(req)` en amont. Le `middleware.ts:49` exclut `/api/` du pipeline — il n'y a donc **aucun** filet CSRF global en secours.

Répartition par surface (compte des handlers mutants non-CSRF) :

| Surface | Handlers CSRF-less | Risque principal |
|---|---|---|
| `settings/*` | 44 | Profile, password, SMTP, staff, custom-fields, pipelines, phone-numbers, scoring, domains |
| `memberships/*` | 30 | Communities, offers, products, lessons, credentials, portal/invite, magic-link, transfer-ownership |
| `payments/*` | 20 | Coupons, payment-links, subscriptions, invoices (incl. `/send`), products, integrations |
| `conversations/*` | 12 | Threads (DELETE), snippets, trigger-links, manual-actions |
| `funnels/*` | 9 | Funnel steps, offers (PUBLISH / DELETE) |
| `ai-studio/*` | 7 | `/deploy`, `/deploy/rollback`, `/deploy/preflight`, `/deploy/unpublish`, `/domains`, `/domains/[id]/verify` |
| `emails/*` | 7 | SMTP config (avec password), domains verify, API keys, test-email |
| `social/*` + `social-posts/*` | 9 | Topics, trends/ai-post, posts (create/update/delete) |
| `agency/*` | 5 | Marketplace services, mobile-app builder, partners, templates |
| `ai/*` + `ask-ai/*` | 6 | Knowledge, playground, conversations |
| `app/*` | 2 | Mobile-app config + invite |
| **Total** | **151** |  |

### Impact (exploitation réaliste)

Un attaquant héberge une page qui soumet un `<form method="POST" action="https://app.syncrolum.com/api/syncrolum/…">` (ou un `fetch` avec `credentials: 'include'`, forçable même sans CORS sur navigateurs anciens / Safari laxiste sur `SameSite=Lax` lors d'une navigation top-level). Un utilisateur authentifié qui visite la page déclenche l'action **depuis sa propre session**, sans bouton cliqué autre que la navigation :

- **Fonds / revenu** : création / activation / suppression de coupons de paiement, payment-links, abonnements, factures, produits payants.
- **Identité** : `settings/profile/password` (changement de mot de passe), `settings/staff/[id]` (ajout / retrait / escalade de permissions), `emails/smtp` (vol de SMTP password par PUT silencieux).
- **Production** : `ai-studio/[id]/deploy` (push forcé d'un projet), `.../deploy/rollback`, `.../deploy/unpublish`, `/domains` (ajout d'un domaine attaquant → récupération de trafic).
- **Communication** : `memberships/portal/magic-link` et `memberships/communities/[id]/invite` (émission d'invites arbitraires), `conversations/threads/[id]/messages` (envoi de messages au nom de la victime).
- **Contenus publics** : `funnels/[id]/steps` (publication / dépublication), `social-posts` (publication sur comptes connectés).

**Pré-requis attaquant**: zéro. Un lien dans un email ou un forum suffit.

### Cause racine

Pattern copié-collé à l'échelle du SaaS. Le défaut `needCsrf: true` est sain, mais la commodité du GET (où `needCsrf: false` est légitime) a été dupliquée dans les handlers POST/PATCH/DELETE. La tripwire I-01 (`auth-coverage.test.ts:1-11`) note explicitement : *« Ne cherche pas à être exhaustif (ce travail est traqué dans §E-03 de AUDIT_SECURITE.md) »*. Volet 4 réalise cet audit exhaustif ; Volet 2 avait ciselé E-03a/b/c sur `clinical`, `superadmin/ai-studio`, `onboarding`, `ideas`, `context switch`, mais **pas** sur la racine `syncrolum/*`.

### Remédiation (M-01)

**Vague unique, 151 modifications 1-ligne** — remplacer `{ needCsrf: false }` par `{ needCsrf: true }` (ou retirer l'option et laisser le défaut) sur chaque mutation POST/PATCH/PUT/DELETE listée. Les GET restent sur `needCsrf: false`.

**Deux garde-fous additionnels** :

1. Tripwire généralisé dans `auth-coverage.test.ts` qui scanne `src/app/api/syncrolum/**/route.ts` et échoue CI si un `export async function (POST|PATCH|PUT|DELETE)` est suivi (± 60 lignes) de `needCsrf: false` sans `verifyCsrf(` compagnon.
2. Durcir `requireUserAndOrg` pour **refuser** `needCsrf: false` quand `req.method !== 'GET'` (erreur 500 côté serveur + log ERROR). Compatible avec les rares cas où un dev voudrait passer explicitement par `verifyCsrf` en amont.

**Risque de régression** : faible. Les clients légitimes (notre propre front via `lib/api.ts`) attachent déjà le header `x-csrf-token` sur toutes les mutations (CLAUDE.md §auth). Aucun appelant externe public ne devrait atteindre ces mutations — elles sont toutes sous `/api/syncrolum/*` et exigent déjà un JWT.

**Test** : les E2E Playwright de Volet 3 doivent passer sans toucher — ils utilisent `apiFetch` qui attache le CSRF.

**Effort** : 2-3h (sed + manuel sur ~30 fichiers qui ne suivent pas le pattern exact, re-run tests).

---

## P1 / M-02 — PATCH `payment-links/[id]` écrit `title` sans validation Zod

### Constat

`frontend/src/app/api/syncrolum/payments/payment-links/[id]/route.ts:25-32`
```ts
const body = await req.json().catch(() => ({}));
const updated = await prisma.paymentLink.update({
  where: { id },
  data: {
    active: body.active !== undefined ? Boolean(body.active) : existing.active,
    title: body.title || existing.title,
  },
});
```

`body.title` est écrit tel quel : type arbitraire (TypeScript ment si on envoie `{title: {evil: true}}`), longueur non bornée, pas de trim. Prisma castera, mais une chaîne de 10 Mo est acceptée et stockée.

### Impact

- **Stockage** : un titre de 1 Mo × N links fait gonfler la DB.
- **XSS stocké** si un front future-vient affiche `title` sans escape (actuellement React échappe par défaut, mais un consommateur mobile ou email pourrait pas).

### Remédiation (M-02)

Ajouter un schéma Zod aligné sur `payment-links/route.ts` (POST) :
```ts
const UpdateBody = z.object({
  active: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
});
```

Effort: 5 min. Même schéma pour `payments/coupons/[id]` (actuellement `Boolean(body.active)` safe mais inconsistant).

---

## P2 / L-01 — `calendars/public/[slug]` expose `assignedToUserId` dans les slots occupés

### Constat

`frontend/src/app/api/syncrolum/calendars/public/[slug]/route.ts:78-91`

L'endpoint public de réservation renvoie, pour chaque RDV existant dans la journée, `{ id, startAt, endAt, status, assignedToUserId }`. Les champs `id` et `assignedToUserId` ne sont pas nécessaires côté public pour calculer la disponibilité — seuls `startAt`/`endAt` + un mapping staff→disponibilité le sont.

### Impact

Faible (L). Un scrapeur peut lister les user-ids du staff d'un sous-compte via brute-force du slug. Les user-ids sont des CUID non devinables → pas de pivot d'attaque direct.

### Remédiation (L-01)

Retirer `id` et `assignedToUserId` du `select`. Le moteur `computeAvailability` prend déjà les slots en tant que paires de dates.

Effort: 2 min.

---

## FP (findings H éliminés par vérification manuelle)

Le scanner v3 flagguait 5 findings H restants. **Tous** se révèlent FP après lecture ± 100 lignes :

| Fichier | Ligne | Scanner dit | Réalité |
|---|---|---|---|
| `syncrolum/memberships/products/[id]/route.ts` | 82 | FINDMANY_NO_TENANT | `courseComment.findMany({ where: { lesson: { courseId: product.id } } })` — `product` chargé L34 avec `organizationId: auth.organizationId`, donc `product.id` est déjà tenant-safe. Défense en profondeur OK mais non nécessaire. |
| `syncrolum/contacts/route.ts` | 145 | FINDMANY_NO_TENANT | `where = { ...baseWhere, ... }` où `baseWhere` initialisé L72-75 (hors fenêtre ±40) avec `organizationId: auth.organizationId`. Tenant-safe. |
| `syncrolum/opportunities/route.ts` | 118 | FINDMANY_NO_TENANT | `where` initialisé L75-78 avec `organizationId: auth.organizationId`. Tenant-safe (hors fenêtre). |
| `syncrolum/funnels/[id]/analytics/route.ts` | 65, 189 | FINDMANY_NO_TENANT | `funnel` résolu L19-20 avec `organizationId: auth.organizationId`, puis `funnelEvent.findMany({ where: { funnelId } })` est transitively scoped. |

**Action** : raffiner le scanner v4 (élargir la fenêtre à toute la fonction englobante) **si** Volet 5 le demande. Pas de code applicatif à toucher.

---

## Bruit scanner (L) — pagination manquante sur listings bornés

150+ findings `MISSING_PAGINATION` sur listings qui sont déjà bornés serveur-side par `Math.min(Number(limit), 200)` ou équivalent. Architectural fine, **pas** une vulnérabilité ni un bug. Mentionné ici pour mémoire : on ne corrige rien, on ne commit rien.

---

## §8 — Plan de remédiation chiffré

| Ticket | Action | Fichiers | Effort | Risque régression |
|---|---|---|---|---|
| **M-01-a** | Scripter la réécriture `needCsrf: false → true` sur les 151 mutations POST/PATCH/PUT/DELETE ; commit par surface (settings, memberships, payments, …) | 93 fichiers | 2h | Faible |
| **M-01-b** | Étendre `auth-coverage.test.ts` avec un `describe('V4 — CSRF exhaustif syncrolum')` qui scanne récursivement et échoue sur chaque mutation CSRF-less | +1 test | 20 min | Nul |
| **M-01-c** | Durcir `_helpers.ts: requireUserAndOrg` pour **refuser** `needCsrf: false` sur méthodes autres que GET/HEAD (throw 500 + log ERROR) | 1 fichier | 10 min | Nul (tripwire b catche avant la prod) |
| **M-02** | Zod sur PATCH `payment-links/[id]` + `coupons/[id]` | 2 fichiers | 10 min | Nul |
| **L-01** | Retirer `id, assignedToUserId` du select public calendars | 1 fichier | 5 min | Nul |

**Total chemin critique**: ~2h30, 97 fichiers touchés, 4 commits suggérés (M-01-a par surface, M-01-b+c combinés, M-02, L-01).

---

## Ce que ce volet **n'a pas** audité

- **Clinical** (`src/lib/clinical/*`, `/api/lot5/*`) — déjà couvert par C-01 + I-01 au volet 2.
- **Webhooks Bictorys** — scellé par `webhook/handler.ts` (PROTECTED), CSRF non applicable (signature HMAC).
- **Cron routes** — scellées par E-01 + `verifyCronSecret` (tripwires I-01).
- **Auth** (`/api/auth/*`) — scope CLAUDE.md « ne pas toucher ».
- **Routes marketing publiques** (`/p/*`, `/embed/*`, AI Studio public sites) — pas sous `/api/`, pas de mutation serveur sensible dans leur surface.

---

## Prochaine étape

Attendre l'approbation utilisateur pour **M-01-a → M-01-c → M-02 → L-01** sous forme de 4 commits atomiques, poussés en une seule opération après `pnpm format && lint && typecheck && test && build`.
