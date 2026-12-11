# Cahier des charges — Syncrolum OS V2

**Version** : 1.0 · **Date** : 2026-12-11 · **Statut** : v1-shipped
**Propriétaire** : Noko <konenoko83@gmail.com>
**Dépôt** : <https://github.com/nokokone/Syncrolum>

---

## 1. Contexte produit

### 1.1 Identité

**Syncrolum OS V2** (nom de code produit : *RezoFlow*) est un **système d'exploitation SaaS multi-tenant** pour entrepreneurs, agences marketing et leaders de marketing de réseau (MLM) en Afrique francophone de l'Ouest (Côte d'Ivoire, Sénégal, Mali, Niger, Burkina Faso, Guinée, Cameroun, Gabon).

### 1.2 Génèse technique

Fork de `amadou-template` (ancien monorepo Express + Next.js) consolidé sur 2026-05-07 en un **monolithe Next.js 16 App Router** unique (un seul `frontend/` sous `pnpm workspace`). 7 phases de portage (auth → OAuth/notifs → admin → uploads/withdrawals → webhooks/cron → docs/tests → final pass) — **555/555 tests verts** à la clôture du port, **2211/2211 tests verts** après 26 vagues itératives V1→V26.

### 1.3 Positionnement

- **Headless par design** : le starter livre toute la logique métier (auth, paiements, MLM, admin, webhooks, cron) sous forme de routes API JSON ; chaque fork conçoit sa propre UI.
- **Vibe-coding first** : clonage via `gh repo create --template` → `pnpm install` → `DATABASE_URL` Neon → `pnpm dev`. Un développeur débutant livre une feature en décrivant ce qu'il veut à Claude Code.
- **Afrique-centric** : Mobile Money (Wave, Orange Money, MTN MoMo) comme moyen de paiement natif ; 13 langues africaines supportées dans le Studio Vocal (Wolof, Bambara, Dioula, Baoulé, Éwé, Lingala, etc.).

---

## 2. Objectifs & cibles

### 2.1 Objectifs produit

| # | Objectif | Horizon |
|---|---|---|
| O1 | Permettre à un entrepreneur de lancer son activité en ligne (site, paiement, CRM, affilié) en < 48 h | v1 |
| O2 | Offrir un back-office MLM de niveau pro (généalogie, commissions multi-niveaux, retraits Mobile Money) | v1 |
| O3 | Isoler strictement les données par organisation (multi-tenant hard) | v1 |
| O4 | Scaler sur Vercel sans surcoût (serverless-first, Fluid Compute) | v1 |
| O5 | Offrir une agence multi-comptes (sous-comptes clients avec cloisonnement) | v1 |
| O6 | Permettre la duplication de système entre leaders MLM (Share Funnels officiels) | v1 |

### 2.2 Cibles utilisateurs

| Persona | Besoin | Modules principaux |
|---|---|---|
| **Leader MLM** | Piloter sa downline, ses commissions, dupliquer son système | Marketing de Réseau (12 modules) |
| **Entrepreneur** | Vendre un produit / service via tunnel + Mobile Money | Funnels + Checkout + CRM |
| **Agence** | Gérer plusieurs clients cloisonnés | Agency mode + sous-comptes |
| **Admin plateforme** | Observer, modérer, bannir, rembourser | Back-office admin |
| **Développeur partenaire** | Forker et customiser son propre SaaS | Starter headless |

---

## 3. Périmètre fonctionnel

### 3.1 Modules livrés (v1)

| Pilier | Module | Routes API | Statut |
|---|---|---|---|
| **Auth & Identité** | Signup + verify-email (code Crockford 8-char) | `/api/auth/signup`, `/verify-email`, `/login`, `/logout`, `/refresh`, `/me`, `/resend-verification` | ✅ |
| | OAuth Google (arctic + PKCE) | `/api/auth/oauth/google/{start,callback}` | ✅ |
| | Reset password (code expirable) | `/api/auth/forgot-password`, `/reset-password` | ✅ |
| **Paiements** | SasPay Mobile Money (adapter + webhook) | `/api/webhooks/saspay`, provider via `PAYMENT_PROVIDER` | ✅ |
| | Stripe (worldwide carte) | `/api/webhooks/stripe` | ✅ |
| | PayPal (worldwide) | `/api/webhooks/paypal` | ✅ |
| | Circuit breaker Redis par provider | `payments/circuit-breaker-redis.ts` | ✅ |
| **Withdrawals** | Retraits avec advisory lock + Serializable tx | `/api/withdrawals` | ✅ |
| | Guards (KYC, tier, cooldown, PIN) | `withdrawals/guards.ts` | ✅ |
| **CRM & Prospects** | Kanban leads + pipelines | `/api/syncrolum/network-marketing/leads/*` | ✅ |
| **Marketing de Réseau** | 12 sous-modules (voir §7) | `/api/syncrolum/network-marketing/*` (19 routes) | ✅ |
| **Agency mode** | Sous-comptes cloisonnés | `/api/workspaces` | ✅ |
| **Admin back-office** | Users, orders, withdrawals, audit log | `/api/admin/*` | ✅ |
| **Uploads** | Cloudinary avec magic-byte validation | `/api/upload` + sniff.ts | ✅ |
| **Emails** | Resend + EmailJob outbox drain | `/api/cron/email-queue-drain` | ✅ |
| **Webhooks** | Idempotency + Serializable tx + outbox | `webhook/handler.ts` | ✅ |
| **Cron** | 6 crons Vercel | `/api/cron/*` | ✅ |

### 3.2 Hors scope v1

- Mobile native apps (iOS / Android) — exposition API JSON prête, client natif non livré
- Visioconférence native (webinaires s'intègrent via lien Zoom/Meet, pas de serveur WebRTC)
- Analytics prédictif IA avancé (modèles ML custom)
- Marketplace de templates tunnels (planifié v2)

---

## 4. Architecture technique

### 4.1 Vue d'ensemble

```
┌─────────────────────────────────────────────────────┐
│          Next.js 16 App Router (frontend/)          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │ Server      │  │ Route        │  │ Client     │  │
│  │ Components  │  │ Handlers     │  │ Components │  │
│  │ (SSR)       │  │ (API JSON)   │  │ (React)    │  │
│  └──────┬──────┘  └──────┬───────┘  └─────┬──────┘  │
│         │                │                 │        │
│         └────────────────┴─────────────────┘        │
│                          │                          │
└──────────────────────────┼──────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
     ┌────▼────┐    ┌──────▼──────┐   ┌────▼─────┐
     │ Prisma  │    │ Upstash     │   │ Vercel   │
     │ (Neon   │    │ Redis       │   │ Cron     │
     │ PG)     │    │ (cache,     │   │          │
     │         │    │ rate-limit) │   │          │
     └─────────┘    └─────────────┘   └──────────┘
          │
    ┌─────┴─────┬──────────┬──────────┐
    ▼           ▼          ▼          ▼
Cloudinary   Resend    SasPay      Google
(uploads)   (email)   (MoMo)      (OAuth)
```

### 4.2 Boot & observabilité

| Élément | Rôle |
|---|---|
| `frontend/instrumentation.ts` | Hook `register()` Next.js — init Sentry (server, edge, client) |
| `lib/server/observability/request-context.ts` | AsyncLocalStorage `makeRequestContext` — attache `requestId`, `userId`, `route` à tous les logs |
| `lib/server/observability/runtime-enforcement.test.ts` | Tripwire : chaque route handler DOIT `export const runtime = 'nodejs'` sinon CI fail |
| `lib/server/logger.ts` | `createLogger()` avec redaction de clés sensibles automatique |

### 4.3 Patterns critiques (invariants CLAUDE.md)

1. **`runtime = 'nodejs'`** sur toutes les routes (Prisma + bcrypt + raw-body incompatibles edge)
2. **Raw body avant JSON parse** sur les webhooks (`await req.arrayBuffer()` puis HMAC puis parse)
3. **Serializable tx + advisory lock** sur les withdrawals (`pg_advisory_xact_lock(hashtext(userId))`)
4. **Outbox pattern** pour side-effects post-webhook (pas de fire-and-forget)
5. **Zéro `console.*`** dans `/api/**` et `/lib/server/**` (tripwire)
6. **Enumeration-resistant signup** (même réponse 201 que l'email existe ou pas, cookies issus par `/verify-email`)
7. **CSRF double-submit** sur tous les POST/PATCH/DELETE (cookie + header)
8. **Access JWT 15 min / Refresh JWT 7 j scoped /api/auth / CSRF token 7 j** — cookies `httpOnly` + `Secure` + `SameSite=Lax`
9. **Jamais `prisma db push`** (colonne `tsvector` GENERATED ne survit pas) → migrations SQL manuelles numérotées

### 4.4 Modèle de données (extrait Organization)

- `User` — compte utilisateur global
- `Organization` — tenant (PRIMARY ou SUB_ACCOUNT via `kind` + `parentOrganizationId`)
- `OrganizationMember` — jonction user ↔ org avec rôle (OWNER / ADMIN / MEMBER)
- `OAuthAccount` — comptes Google liés
- `Order`, `Withdrawal`, `Payout`, `WebhookLog`, `Outbox` — paiements
- `LeaderSnapshot`, `Funnel`, `FunnelStep`, `AiAgent`, `Course` — duplication MLM (V20)
- `ShareFunnelTemplate` (global, migration 26) — tunnels officiels à cloner
- `MlmProspectionTemplate` (global, migration 27) — scripts d'approche localisés
- `Contact`, `Lead`, `Pipeline`, `Deal`, `Task` — CRM

**27 migrations** numérotées (0_init → 27_mlm_prospection_templates). Jamais `db push`.

---

## 5. Charte graphique v2 — Ivoire & Sombre Verdâtre

### 5.1 Source de vérité

- `frontend/src/config/syncrolumDesignSystem.ts` — tokens TypeScript
- `frontend/src/styles/syncrolum-brand.css` — variables CSS brand
- `frontend/src/app/globals.css` — overrides Tailwind legacy

**Lire ces 3 fichiers avant** de créer un nouveau composant ou de choisir une couleur.

### 5.2 Palette (jamais d'autre)

| Rôle | Hex | Usage |
|---|---|---|
| Canvas | `#F4F1EA` | Fond principal application |
| Shell | `#F9F7F2` | Surface secondaire |
| Elevated ivoire | `#FAF8F4` | Cards |
| Dark panel | `#0E1512` | Panneaux stratégiques, ink |
| Elevated dark | `#151F1B` | Cards dark |
| Border dark | `#1F2B26` | Bordures dark |
| **Signature green** | `#1FD67A` | CTA unique par vue |
| Signature hover | `#19BE6B` | État hover CTA |
| Signature tint | `rgba(31,214,122,0.14)` | Backgrounds pilules |
| Signature ink | `#0B5D35` | Texte sur fond ivoire |
| Ink primary | `#0E1512` | Texte principal |
| Ink secondary | `#4A5550` | Texte secondaire |
| Ink muted | `#6E7A74` | Placeholder, muted |
| Border ivoire | `#E3DDD2` | Bordures claires |

### 5.3 Radii

- 24px : shells de page
- 20px : panels stratégiques
- 12px : contrôles (boutons, inputs)
- 10px : pills
- `rounded-full` : badges circulaires

### 5.4 Typographie

- **Inter** : titres, textes UI
- **JetBrains Mono** : eyebrows (10px uppercase tracking-widest), microcopy, montants (`tabular-nums`)

**Jamais d'eyebrow sans mono.**

### 5.5 Shells par domaine

| Domaine | Fond | Texte |
|---|---|---|
| `admin/*` | `#F4F1EA` | `#0E1512` |
| `agency/*` | `#F4F1EA` | `#0E1512` |
| `app/*` (tenant) | `#F4F1EA` | `#0E1512` |
| `platform/*` (SuperAdmin) | `#0E1512` + radial dot | `#F4F1EA` |
| `(auth)/*` | `IvoryAuthSplitView` |

### 5.6 Contraintes UX strictes

- **Une seule CTA signature green par vue** — deux = bug design, promouvoir en secondary
- **Zéro spinner rond** — utiliser `SkeletonBlock`, `CardSkeleton`, `TableSkeleton` en `#EAE5DC` / `#FAF8F4`
- **Zéro `Sparkles` narratif** — icônes `lucide-react` sobres uniquement
- **Focus ring** : `#0E1512` (ink) sur ivoire, `#1FD67A/60` sur dark panel
- **Primitives** depuis `syncrolumDesignSystem.ts` : `BUTTON_CLASSES`, `INPUT_CLASSES`, `CARD_CLASSES`, `PANEL_CLASSES`, `SHELL_CLASSES`

---

## 6. Sécurité & conformité

### 6.1 Auth & session

- JWT access 15 min + refresh 7 j scoped `/api/auth` + CSRF 7 j (double submit)
- OAuth refuse `email_verified !== true` (prévient takeover account par email non vérifié)
- Bcrypt (cost ≥ 10) + politique mot de passe (12 chars min, zxcvbn, HIBP pwned check)
- Rate limits par email (login 10/15min, signup 5/h) + global IP
- Enumeration-resistant signup

### 6.2 Multi-tenant

- `requireOrgRole(min, paramName)` retourne **404 aux non-membres** (pas 403 → zéro leak d'existence d'org)
- Guard `requireMlmUserAndOrg` : auth + check `Organization.mlmEnabled` (opt-out par org)
- Advisory lock PostgreSQL sur withdrawals (`pg_advisory_xact_lock(hashtext(userId))`)

### 6.3 Paiements

- HMAC raw-body sur webhooks (jamais `await req.json()` avant hash)
- Replay window : SasPay 300 s (unix seconds), Stripe 300 s, Bictorys 60 s
- Idempotency-Key obligatoire sur softpay SasPay (évite double débit)
- Circuit breaker Redis par provider (Bictorys outage ≠ ouverture SasPay breaker)
- `BICTORYS_API_KEY` vs `BICTORYS_PRIVATE_KEY` jamais confondues
- Amounts : integer dans unité minimale (FCFA = pas de décimale, USD = cents)

### 6.4 Admin & audit

- Toute mutation admin DOIT appeler `logAdminAction(prisma, {...})` → `AdminAction` row
- Précédence : `USER < ADMIN < SUPERADMIN`
- Refuse de demote le **dernier SUPERADMIN** (prévient lockout)
- Bootstrap : `pnpm db:make-superadmin <email>`

### 6.5 Observabilité

- Sentry init via `instrumentation.ts` (server + edge + client)
- `requestId` propagé via `AsyncLocalStorage` dans tous les logs
- `createLogger()` avec redaction automatique de clés sensibles

### 6.6 Règles d'ingénierie (CLAUDE.md invariants)

- **PROTECTED files** (ne JAMAIS modifier) : `auth.ts`, `crypto.ts`, `logger.ts`, `redis.ts`, `rate-limit-store.ts`, `slug.ts`, `zod-helpers.ts`, `webhook/handler.ts`, `circuit-breaker*.ts`, `saspay.ts`, `oauth/google.ts`, `outbox/dispatcher.ts`, `admin/audit.ts`, middleware HOFs, `request-context.ts`, `instrumentation.ts`, `lib/api.ts`
- `pnpm format && lint && typecheck && test` **avant chaque commit** (non négociable)
- `pnpm db:push` **INTERDIT** (`tsvector` GENERATED column pète)

---

## 7. Module Marketing de Réseau (focus produit v1)

### 7.1 Vision

Permettre à un leader MLM africain de piloter son réseau de A à Z depuis une interface unique : prospection → recrutement → activation → duplication → commissions → retrait Mobile Money → scalabilité par Share Funnels officiels.

### 7.2 Les 12 sous-modules (shipped V1→V24)

| V | Module | Composant | Routes API | Statut |
|---|---|---|---|---|
| V1 | **Pilotage & Hub** | `NetworkMarketingHub.tsx` | `/stats`, `/commissions` | ✅ |
| V2 | **CRM Kanban prospects** | `CrmKanban.tsx` | `/leads`, `/leads/[id]` | ✅ |
| V3 | **Arbre & Généalogie** | `NetworkTree.tsx` | `/genealogy`, `/placement` | ✅ |
| V4 | **Webinaires & Closing live** | `WebinarsHub.tsx` | `/webinars/register` | ✅ |
| V5 | **Boîte de réception unifiée** | `UnifiedInboxHub.tsx` | `/inbox/mark-read`, `/inbox/reply` | ✅ |
| V6 | **RezoPay · Portefeuille & Retraits** | `NetworkWallet.tsx` | `/payout` | ✅ |
| V7 | **Packs & Licences** | `PacksLicensesHub.tsx` | `/packs/subscribe` | ✅ |
| V8 | **Sous-agents marchands terrain** | `SubAgentsHub.tsx` | `/subagents/invite` | ✅ |
| V9 | **Station RezoBrain IA** | `RezoBrainStation.tsx` | `/ai/ask` | ✅ |
| V10 | **Checkout Mobile Money** | `CheckoutMoMoHub.tsx` | `/checkout/initiate` | ✅ |
| V17-V20 | **Duplication + Share Funnels** | `DuplicationClient.tsx` | `/share-funnels`, `/share-funnels/clone` | ✅ |
| V21 | **Simulateur IA · Projection revenus** | `MlmSimulatorClient.tsx` | (pure client, calcul local) | ✅ |
| V22 | **Prospection IA · Scripts d'approche** | `MlmProspectionClient.tsx` | `/prospection`, `/prospection/generate` | ✅ |
| V23/V26 | **Onglet Commissions & Primes dédié** | `MlmCommissionsClient.tsx` | `/stats` | ✅ |
| V23/V26 | **Onglet Tunnels & Outils d'Équipe** | `MlmToolsClient.tsx` | `/share-funnels` | ✅ |
| V24 | **Échelle 6 Paliers (Ranks Ladder)** | `MlmRanksLadder.tsx` | `/stats` | ✅ |

### 7.3 Système de rangs (6 paliers Syncrolum)

Source de vérité partagée entre `MlmSimulatorClient` et `MlmRanksLadder` :

| Rang | BV groupe requis | Bonus mensuel |
|---|---|---|
| Starter | 0 | — |
| Saphir | 500 000 BV | 15 000 FCFA |
| Rubis | 2 000 000 BV | 50 000 FCFA |
| Émeraude | 5 000 000 BV | 150 000 FCFA |
| Diamant | 15 000 000 BV | 500 000 FCFA |
| Double Diamant | 50 000 000 BV | 1 500 000 FCFA |

**Commissions multi-niveaux** : 20 % directs + 5 à 12 % profondeur sur 5 niveaux = ~15 % moyen pondéré.

### 7.4 Isolation par organisation

- Flag `Organization.mlmEnabled Boolean @default(true)` (migration 25)
- Helper `requireMlmUserAndOrg(req)` : 403 `MLM_DISABLED` si flag false
- Toutes les routes `/api/syncrolum/network-marketing/*` passent par ce guard
- Admin peut toggle depuis `SuperAdminConsole`

### 7.5 Share Funnels officiels (seed V20)

- `SYN-MLM-48H` — Tunnel recrutement MLM 48h
- `SYN-DETOX-BIO` — Tunnel produit bien-être bio
- `SYN-WEBINAR-EVG` — Webinaire evergreen opportunité

Clonage transactionnel : `shareFunnelTemplate.update` cloneCount + `funnel.create` + `funnelStep.createMany` dans la même tx Prisma.

### 7.6 Templates Prospection IA (seed V22)

6 templates localisés par pain point + canal + langue :

- `BIZ-TIME-WA-FR`, `BIZ-MONEY-WA-FR`, `BIZ-FOMO-WA-FR` (WhatsApp Business)
- `HEALTH-TIME-WA-FR` (WhatsApp Santé)
- `BIZ-MONEY-EMAIL-FR` (Email Business)
- `BIZ-CAREER-WA-FR-CI` (WhatsApp Carrière CI)

Substitution serveur déterministe (regex `{{var}}` replacement). Rate limit in-memory 60 gen/min/org. Zéro dépendance LLM externe.

---

## 8. Stack technique

### 8.1 Runtime & frameworks

| Couche | Techno | Version |
|---|---|---|
| Runtime | Node.js | ≥ 20 (26 LTS recommandé sur Vercel) |
| Package manager | pnpm | ≥ 9 |
| Framework | Next.js | 16 (App Router) |
| UI | React | 19 |
| Langage | TypeScript strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` | 5.x |
| Styling | Tailwind CSS | v4 zero-config |
| ORM | Prisma | 5.22 |
| Database | PostgreSQL (Neon) | 16 |
| Cache / rate-limit | Upstash Redis | — |

### 8.2 Services tiers

| Service | Rôle | Env |
|---|---|---|
| **Neon** | Postgres managed (auto-pause free tier) | `DATABASE_URL` |
| **Upstash Redis** | Cache, rate-limit, circuit breaker | `UPSTASH_REDIS_REST_*` |
| **Cloudinary** | Uploads images + CDN | `CLOUDINARY_*` |
| **Resend** | Emails transactionnels | `RESEND_*` |
| **SasPay** | Mobile Money Afrique (Wave, Orange, MTN) | `SASPAY_*` |
| **Stripe** | Cartes worldwide | `STRIPE_*` |
| **PayPal** | Worldwide fallback | `PAYPAL_*` |
| **Google OAuth** | Sign in with Google | `GOOGLE_CLIENT_*` |
| **Sentry** | Error tracking | `SENTRY_DSN` |
| **Vercel Cron** | Tâches planifiées | `CRON_SECRET` |

### 8.3 Dev & qualité

| Outil | Rôle |
|---|---|
| Vitest | Tests unitaires + intégration (2211 tests) |
| ESLint 9 flat config | Lint (0 warning policy) |
| Prettier | Format |
| `pnpm format && lint && typecheck && test` | Pre-commit obligatoire |
| Tripwire V12 (charter-v2) | Auto-découverte des composants MLM + check charte |
| Tripwire `runtime-enforcement` | Vérifie `runtime = 'nodejs'` sur toutes les routes |
| Tripwire `console-ban` | Interdit `console.*` dans `/api/**` et `/lib/server/**` |
| Tripwire `auth-coverage` | Vérifie que chaque route a son guard |

### 8.4 Déploiement

- **Vercel** (serverless-first, Fluid Compute)
- Node.js 26 LTS
- Région : auto (edge network)
- `vercel.json` : 6 crons déclarés
- Preview URLs par PR (Preview deployments)

---

## 9. Workflow & gouvernance

### 9.1 Branching

- `main` = production
- Pas de branches de feature (vibe-coding direct sur main avec garde-fous tripwires)
- Chaque commit passe par `pnpm format && lint && typecheck && test` avant push

### 9.2 Conventional Commits

```
feat(mlm): …
fix(auth): …
refactor(mlm): …
docs: …
chore: …
```

Tous les commits terminent par :

```
Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
```

### 9.3 Configuration Git

- `user.name="Noko"`, `user.email="konenoko83@gmail.com"` (per command, jamais `git config --global`)
- Hooks pre-commit JAMAIS skippés (`--no-verify` interdit sans instruction explicite)
- `NODE_OPTIONS="--max-old-space-size=8192"` pour `tsc --noEmit`

### 9.4 Prisma — évolution schéma

**INTERDIT** : `prisma db push` (la colonne `DocumentChunk.tsv` GENERATED ne survit pas).

**Protocole** :
1. Écrire `prisma/migrations/NN_<name>/migration.sql` (NN = numéro séquentiel)
2. Modifier `schema.prisma`
3. Appliquer manuellement : `pnpm exec prisma db execute --file prisma/migrations/NN_<name>/migration.sql`
4. Enregistrer : `pnpm exec prisma migrate resolve --applied NN_<name>`
5. `pnpm exec prisma generate`

**Alternative CI** : `pnpm exec prisma migrate deploy`.

### 9.5 Historique des vagues (V1→V26)

| V | Thème |
|---|---|
| V1-V10 | 10 sous-modules MLM câblés (Hub, CRM, Tree, Webinars, Inbox, Wallet, Packs, SubAgents, RezoBrain, Checkout) |
| V11 | Flag `mlmEnabled` par org (migration 25) |
| V12 | Tripwire charter-v2 auto-découverte |
| V13-V14 | Refactor Hub landing (NetworkMarketingClient supprimé) |
| V15-V16 | Reshape Accès rapides |
| V17 | 10ᵉ onglet Duplication dans Hub |
| V18 | Reskin charter v2 DuplicationClient (124 corrections) |
| V19 | Purge `?legacy=true` |
| V20 | Share Funnels (Prisma 26 + 3 seeds + routes) |
| V21 | Simulateur IA (curseurs + projection paliers) |
| V22 | Prospection IA (Prisma 27 + 6 seeds + substitution serveur) |
| V23 | Barre structurelle 5-onglets + pages /commissions /tools |
| V24 | MlmRanksLadder (6 paliers verticaux) |
| V25 | Fix login double-click + résilience `mlmEnabled` missing (P2022) |
| V26 | Suppression barre structurelle V23 + nav Hub flex-wrap |

---

## 10. Roadmap

### 10.1 Court terme (v1.x)

- [ ] **QA visuelle complète** des 12 modules MLM dans le pane Browser (bloqué par Neon pause)
- [ ] **Appliquer migrations 26 + 27** (`prisma migrate deploy`) à la DB production
- [ ] **Ably real-time** : notifications push navigateur sur nouveaux leads + commissions
- [ ] **Export CSV** historique transactions RezoPay (bouton déjà présent, backend partiel)
- [ ] **Admin toggle `mlmEnabled`** depuis SuperAdminConsole (UI prête, route existe)

### 10.2 Moyen terme (v2)

- [ ] **Mobile app React Native** (consomme la même API JSON)
- [ ] **Marketplace templates tunnels** payants entre leaders
- [ ] **Studio Vocal** intégration ElevenLabs (13 langues africaines)
- [ ] **Multi-devise** : XOF, XAF, EUR, USD
- [ ] **KYC natif** (upload pièce identité + validation IA)

### 10.3 Long terme (v3)

- [ ] **IA prédictive** : scoring prospects, détection churn downline
- [ ] **White-label** complet (chaque agence a sa marque)
- [ ] **Blockchain** : wallet crypto + stablecoin pour retraits internationaux
- [ ] **Communauté** : forums, mentorat, événements physiques intégrés

---

## 11. KPIs & métriques

### 11.1 KPIs produit

| KPI | Cible v1 | Mesure |
|---|---|---|
| Time-to-first-sale (TTFS) | < 48 h | Dashboard admin |
| Taux activation leader MLM | > 60 % des signup → 1er filleul en 30 j | `/stats` par org |
| Downline moyenne par leader actif | > 15 filleuls à 90 j | `/genealogy` |
| Taux rétention paliers (30 j) | > 85 % | `/stats.rank` |
| Taux conversion Share Funnel | > 10 % (clone → signup filleul) | `cloneCount` tracking |

### 11.2 KPIs techniques

| KPI | Cible | Mesure |
|---|---|---|
| Uptime | 99.9 % | Vercel + Sentry |
| P95 latence `/stats` | < 400 ms | Vercel analytics |
| Tests verts | 100 % (2211/2211) | CI tripwires |
| Coverage auth/payments | 100 % | Vitest coverage |
| TTI dashboard | < 2.5 s | Lighthouse |

### 11.3 KPIs business

| KPI | Cible v1 | Mesure |
|---|---|---|
| Orgs actives / mois | > 500 | Admin dashboard |
| Volume transactions Mobile Money / mois | > 50 M FCFA | SasPay + outbox |
| Taux commission plateforme | 3 % | Set via `PLATFORM_FEE_PCT` |
| Churn mensuel | < 5 % | Cohort analysis |

---

## 12. Annexes

### 12.1 Variables d'environnement critiques

```bash
# Database
DATABASE_URL=postgresql://...

# Auth & Session
JWT_SECRET=<min 32 chars>
COOKIE_PREFIX=app

# OAuth Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=

# Paiements
PAYMENT_PROVIDER=saspay  # bictorys | saspay | stripe | paypal
SASPAY_API_KEY=
SASPAY_WEBHOOK_SECRET=  # affiché UNE fois à la création
STRIPE_SECRET_KEY=
PAYPAL_CLIENT_SECRET=

# Services
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
CLOUDINARY_URL=
RESEND_API_KEY=

# Admin
CRON_SECRET=<min 32 chars>
SENTRY_DSN=

# MLM policies
WITHDRAWAL_BALANCE_CHECK=1
EMAIL_JOB_RETENTION_DAYS=30
```

### 12.2 Commandes pnpm essentielles

```bash
pnpm dev                  # Next.js :3000 Turbopack
pnpm build                # Build production
pnpm db:migrate:dev       # Prisma migrate dev
pnpm db:migrate:deploy    # Prisma migrate CI/prod
pnpm db:migrate:status    # Statut migrations
pnpm db:studio            # Prisma Studio :5555
pnpm db:make-superadmin   # Bootstrap SUPERADMIN
pnpm typecheck            # tsc --noEmit
pnpm lint                 # ESLint 0-warning
pnpm test                 # Vitest 2211 tests
pnpm format               # Prettier
pnpm smoke:auth           # UAT auth happy path
```

### 12.3 Fichiers de référence

- `CLAUDE.md` (racine) — Instructions projet pour Claude Code
- `WORKFLOW.md` — Vibe-coding workflow beginner
- `PRUNING.md` — Protocole suppression features optionnelles
- `.planning/features.json` — Manifest machine-readable des surfaces
- `README.md` — Contract public (endpoints, env, deploy)
- `STATUS.md` — Roadmap historique du port
- `.planning/SASPAY_BRIEF.md` — Spec Mobile Money v1

### 12.4 Contacts

| Rôle | Contact |
|---|---|
| Owner produit | konenoko83@gmail.com |
| Dépôt | https://github.com/nokokone/Syncrolum |
| Issues | https://github.com/nokokone/Syncrolum/issues |

---

**Fin du cahier des charges · v1.0 · 2026-12-11**
