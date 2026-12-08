# Cahier des charges — Syncrolum

**Version** : 1.0
**Date** : 2026-12-08
**Statut** : Production (déployé sur `https://syncrolum.vercel.app`)
**Dépôt** : `github.com/nokokone/Syncrolum` (branche `main`)

---

## 1. Résumé exécutif

**Syncrolum** est une plateforme SaaS tout-en-un pensée pour les PME, agences et entreprises africaines et internationales. Elle réunit CRM, pipeline de ventes, automatisations marketing, prise de rendez-vous, formulaires, paiements, LMS/memberships, sites & funnels, social planner multi-canal, communication unifiée (email / SMS / WhatsApp) et une suite verticale clinique (FHIR-ready) dans un espace unique, multi-tenant et multi-marque.

**Positionnement** : remplacer 8+ outils (CRM, emailing, calendrier, formulaires, paiements, LMS, site builder, social) par une plateforme unique, avec un modèle d'agence white-label et des modules verticaux (santé, éducation, network-marketing).

**État d'avancement (2026-12-08)** :
- 570 routes API (`/api/**`), 237 modèles Prisma, 177 pages locale-aware, 240 composants React.
- 1 846 tests unitaires verts, 0 erreur TypeScript, build production OK.
- Déployé sur Vercel avec 14 crons actifs, 5 locales (fr, en, es, de, ar).
- Sécurité : HMAC webhook, advisory-lock PostgreSQL pour les retraits, requireClinicalAuth sur les endpoints médicaux, CSRF double-submit, JWT access/refresh scopés, headers HSTS / X-Frame-Options / X-Content-Type-Options en prod.

---

## 2. Contexte et vision

### 2.1 Problème
Les PME africaines et internationales empilent 8 à 12 outils (HubSpot + Mailchimp + Calendly + Typeform + Stripe + Teachable + WordPress + Buffer + …) pour gérer leur activité. Chaque outil impose son propre tarif, sa propre interface, ses propres intégrations à construire. Le temps passé à **copier-coller entre outils** dépasse souvent le temps passé à vendre.

### 2.2 Vision
Une plateforme unifiée où :
- **Les données circulent** : un lead capturé par un formulaire entre dans le CRM, déclenche une séquence email/SMS/WhatsApp, puis une opportunité dans le pipeline, puis un paiement via Bictorys/PayTech/Chariow/Stripe, puis l'accès à un cours LMS.
- **Les équipes sont unifiées** : rôles granulaires (User / Admin / SuperAdmin + Owner / Admin / Member d'une organisation).
- **Le modèle est multi-tenant** : agences gérant plusieurs sous-comptes clients (white-label).
- **Les paiements sont locaux** : Mobile Money (Wave, Orange Money, MTN, Moov) + carte bancaire via Bictorys / PayTech / Chariow + Stripe pour l'international.
- **Les modules sont verticalisables** : clinique (lot5, FHIR-ready), LMS/memberships, network marketing, immobilier.

### 2.3 Utilisateurs cibles
| Segment | Besoin principal |
|---|---|
| PME commerciales | CRM + pipeline + marketing + paiements |
| Agences digitales | Multi-tenant + white-label + facturation agence |
| Cliniques & praticiens | Admissions, consultations, FHIR, paiements Mobile Money |
| Formateurs & coachs | LMS + memberships + sites de vente |
| Network marketing | MLM + commissions + duplication |
| Sites e-commerce | Funnels + sites + paiements |

---

## 3. Périmètre fonctionnel

### 3.1 Modules transverses

#### Authentification & autorisation
- Signup/login/verify-email/forgot-reset-password avec rate-limiting par email et par IP.
- JWT access (15 min) + refresh (7j, scopé `/api/auth`) + CSRF double-submit.
- Google OAuth (arctic + PKCE), extensible (Github/Apple prévus).
- Rôles applicatifs : `USER < ADMIN < SUPERADMIN`.
- Rôles organisationnels : `MEMBER < ADMIN < OWNER` (routes retournant 404 aux non-membres pour ne pas leaker l'existence).
- Cookies `httpOnly` + `Secure` + `SameSite=Lax` namespacés par `COOKIE_PREFIX`.
- Signup enumeration-resistant (201 identique quel que soit l'état de l'email).
- Audit trail : chaque mutation admin passe par `logAdminAction(prisma, {...})` → table `AdminAction`.

#### Multi-tenant & organisations
- `Organization` + `OrganizationMember` avec promotion d'OWNER transactionnelle (3 ops atomiques).
- Isolation par `organizationId` sur les modèles métier (`Contact`, `Deal`, `Order`, `Campaign`, …).
- Sub-accounts (modèle agence) : gestion de clients sous le compte agence.
- Facturation agence séparée (`agency-billing`).

#### Notifications
- `createNotification(prisma, input)` obligatoire (dedupe `P2002`).
- `NotificationPreferences` par utilisateur.
- Templates typés (`notifications/templates.ts`) avec `dedupeKey` systématique.
- Canaux : in-app, email (Resend), SMS, WhatsApp, push.

#### Outbox + Cron
- Pattern outbox atomique : `enqueueOutbox(tx, event)` à l'intérieur de la transaction webhook.
- 14 crons Vercel actifs : outbox-drain (1m), email-queue-drain (1m), automations-drain (1m), social-publish-drain (1m), verification-cleanup (1h), order-expiration (5m), webhook-log-purge (daily), email-job-purge (daily), calendar-reminders, email-campaigns, social-intelligence, social-listening, social-trends, automations-tick.
- Coordination multi-instance via `leader-lease.ts` (Redis).

#### Observabilité
- Sentry (serveur + edge + client) initialisé dans `instrumentation.ts` register-hook.
- `withRequestContext()` enveloppant chaque handler → logs auto-attachés `requestId` / `userId` / `route`.
- Runtime-enforcement test CI : chaque route sous `app/api/**` doit `export const runtime = 'nodejs'`.

### 3.2 Modules métier

#### CRM & pipeline
- `Contact`, `CrmCompany`, `ContactSmartList`, `ContactDocument`, `ContactBulkActionJob`.
- `Pipeline`, `PipelineStage`, `Deal`, `Task`, `Opportunity`.
- Smart-lists avec filtres dynamiques + segmentation.
- ContactProfile360 (cockpit contact unifié).
- Custom fields par organisation.

#### Automatisations marketing
- `Automation`, `AutomationRun`, `AutomationFolder`, `AutomationWorkflow`, `AutomationEnrollment`, `AutomationExecutionLog`.
- Déclencheurs : événement CRM, soumission formulaire, paiement, tag, date, webhook.
- Actions : email, SMS, WhatsApp, waits, conditions, webhooks, mise à jour contact.
- `AutomationGlobalSettings` par organisation.

#### Calendrier & rendez-vous
- `Appointment`, `Calendar`, `CalendarGroup`, `CalendarEquipment`, `CalendarRoom`, `CalendarSchedule`.
- `CalendarConnection` (Google / Outlook).
- Preferences, availability, booking settings, troubleshooting modal.
- Service menus (menu de services par praticien).

#### Formulaires & funnels
- `Form`, `FormSubmission`.
- `Funnel`, `FunnelStep`, `FunnelPage`.
- Soumission → Contact + déclenche automatisation.

#### Sites, pages & sites de vente
- `Site`, `SitePage`, `SiteFolder`, `SiteDomain`, `SiteProject`, `SitePageProduct`, `BlogSite`.
- Custom domains (vérification DNS).
- Bio pages (`/bio/[slug]`).

#### Communication unifiée (Inbox)
- `Conversation`, `Message`, `SmsLog`, `SmsProvider`, `SmsRouting`.
- Canaux : email, SMS, WhatsApp, chat site.
- Inbox unifiée (`InboxClient.tsx`, `ConversationsClient.tsx`).

#### Paiements
- `Order`, `Transaction`, `Product`, `Withdrawal`.
- Interface `PaymentProvider` pluggable :
  - **Bictorys** (default) : charges + payouts, 2 clés distinctes, webhook HMAC, replay-window 60s, circuit-breaker in-memory.
  - **PayTech** : carte + Mobile Money UEMOA (SN, CI, ML, BF, TG, BJ, CM), HMAC + SHA256-of-keys, form-encoded IPN.
  - **Chariow** : checkout hébergé Mobile Money, réconciliation pull + webhook Pulse.
  - **Stripe** : worldwide, Checkout hosted + inline, subscriptions, Customer Portal.
  - **Moneroo** : UEMOA + CEMAC, X-Moneroo-Signature.
- Retraits race-free : `pg_advisory_xact_lock(hashtext(userId))` + Serializable tx.
- Guards retour : stable error codes (`AMOUNT_BELOW_MIN`, `DAILY_LIMIT_EXCEEDED`, `COOLDOWN_ACTIVE`, `PIN_INVALID`, `INSUFFICIENT_BALANCE`, …).
- Montants en **entier smallest currency unit** (FCFA sans décimales, USD en cents).
- RTGS (règlement interbancaire temps-réel) dédié.

#### LMS & memberships
- `Course`, `Module`, `Lesson`, `Quiz`, `QuizQuestion`, `Certificate`.
- `Membership`, `MembershipPlan`, `Learner`, `Enrollment`, `Progress`.
- Learners directory, course builder step-by-step.
- Pricing / dunning / DGI (conformité fiscale Côte d'Ivoire).
- Certifying evaluation session (sessions d'évaluation certifiantes).

#### Clinique (lot5, FHIR-ready)
- `Admission`, `Encounter`, `Patient`, `Prescription`.
- Routes `/api/clinical/{admissions,encounters,fhir,fhir-audit,intake,intake-webhook,payment-webhook,payments,payouts,prescriptions,invoices,opportunities,contacts}`.
- FHIR intake (ingestion ressources FHIR R4) + audit log.
- Consultation cockpit + cash closure + pipeline patients.
- **WavePayTerminal** (paiement sur place via Wave).
- Protégées par `requireClinicalAuth(req)` (helper dédié, cookies-based, test-friendly).

#### Social planner multi-canal
- `SocialPost`, `SocialSequence`, `SocialChannel`.
- Multi-canal : Facebook, Instagram, LinkedIn, TikTok, YouTube, Twitter/X, WhatsApp, Threads.
- Telemetry (workflow waterfall), listening, trends, intelligence.
- Sequences multi-étapes.

#### Médias
- `FileUpload` (Cloudinary).
- Magic-byte validation (`upload/sniff.ts`) contre `UPLOAD_ALLOWED_MIME` (jamais confiance à `File.type` seul).
- Asset details, import URL, picker, folder upload.

#### Email studio
- MJML editor, templates typés, risk-assessor (spam score, reputation).
- DNS/SMTP diagnostics (SPF, DKIM, DMARC).
- Campagnes, transactionnel (OTP), queue (`EmailJob`).

#### Admin back-office
- SuperAdminConsole, AdminSectionClient, AdminSidebar.
- Recherche utilisateurs, détail, changement de rôle (refuse de démotioner le dernier SUPERADMIN).
- Filtrage orders, withdrawals (annulation manuelle).
- Audit log paginé/filtrable (`AdminAction`).
- `/me` probe admin.
- Bootstrap : `pnpm db:make-superadmin <email>`.
- MLM-config + RBAC pages dédiées.

#### Platform (console propriétaire)
- Platform layout + sidebar.
- Dashboard, features toggles, owner-vault, tenants management.

#### Verticaux additionnels
- **Network marketing** : MLM, commissions, duplication (`DuplicationClient.tsx`).
- **Properties / immobilier** : `PropertiesClient.tsx`.
- **Phone** : numéros, routage SMS, manage numbers tab.
- **Reports & dashboards** : widgets custom.
- **Launchpad** : parcours onboarding + rewards.
- **Ask AI** : assistant IA contextuel.

### 3.3 AI Studio (différenciateur)
- `AIStudioProject`, `AIStudioFile`, `AIStudioVersion`.
- Creation engine : project-generator, sandbox-bundler, schema, version-manager.
- Deployment engine : domain-verifier, preflight-checker, publisher.
- Code editor : file-validator, code-diagnostics, code-sync.
- Governance : quota-enforcer, crypto.
- Integrations : native-connectors.
- Templates : template-manager + catalog (sites, memberships).
- Visual builder : bridge-protocol.
- AI engine : provider-adapter, generator, provider.
- Code healing (auto-correction).
- Chat conversationnel pour itération.

---

## 4. Architecture technique

### 4.1 Stack
| Couche | Technologie |
|---|---|
| Framework | Next.js 16.2 (App Router + Turbopack) |
| Runtime | Node.js 20+ (jamais Edge — Prisma + bcrypt requis) |
| UI | React 19.2, Tailwind CSS 4.3 (zero-config) |
| i18n | next-intl 4.3 (fr, en, es, de, ar) |
| ORM | Prisma 5.22 |
| Base | PostgreSQL (Neon serverless) |
| Cache / rate-limit | Upstash Redis 1.34 |
| TypeScript | 5.7 strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` |
| Tests | Vitest 3.2 (1 846 tests, 185 fichiers) |
| Lint/format | ESLint 9 flat config + Prettier |
| Monorepo | pnpm 9 workspace (frontend/, racine orchestrateur) |
| Authentification | JWT custom + Google OAuth via arctic 3.7 |
| Hash passwords | bcryptjs 3.0 |
| Validation | Zod 4.4 |
| Email | Resend 6.12 |
| Médias | Cloudinary 2.10 |
| Monitoring | Sentry 10.52 |
| Déploiement | Vercel |

### 4.2 Structure
```
frontend/
├── src/
│   ├── app/
│   │   ├── api/                   # 570 route handlers
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   ├── clinical/          # Clinique lot5, FHIR
│   │   │   ├── cron/              # 14 crons Vercel
│   │   │   ├── lot5/              # Modules lot5 (clinique, facturation)
│   │   │   ├── syncrolum/         # Modules métier (70+ sous-modules)
│   │   │   └── webhooks/          # Bictorys, SMS, lot5/payments
│   │   └── [locale]/              # 177 pages locale-aware
│   │       ├── (auth)/
│   │       ├── admin/
│   │       ├── agency/
│   │       ├── app/               # 55 modules app
│   │       ├── platform/
│   │       └── superadmin/
│   ├── components/                # 240 composants
│   │   ├── admin/, agency/, ai-studio/, brand/, clinical/
│   │   ├── part6/                 # Community, LMS, marketing, memberships
│   │   └── ui/
│   ├── lib/
│   │   ├── server/                # Code serveur (auth, middleware, outbox, …)
│   │   ├── ai-studio/             # Engines AI Studio
│   │   ├── syncrolum/             # Modules syncrolum
│   │   └── clinical/
│   ├── types/, data/, config/, contexts/, styles/
│   ├── i18n/                      # next-intl routing + messages
│   └── middleware.ts              # Locale-aware middleware
├── prisma/
│   ├── schema.prisma              # 237 modèles
│   ├── schema.clinical-lot5.prisma
│   └── schema.social-planner.prisma
├── scripts/                       # Seeds, tests harnesses, maintenance
└── vercel.json                    # 14 crons déclarés
```

### 4.3 Boot flow
1. `instrumentation.ts` → `register()` hook Next.js → Sentry serveur/edge init.
2. Chaque route handler :
   - `export const runtime = 'nodejs'` (gaté par CI).
   - `verifyCsrf(req)` pour mutations.
   - `requireAuth` / `requireAdmin` / `requireSuperadmin` / `requireOrgRole` / `optionalAuth` au top.
   - Corps wrappé dans `withRequestContext()` pour corrélation logs.
3. Providers optionnels bootés conditionnellement (Cloudinary / Resend / Bictorys / Google OAuth → 503 silencieux si non configurés).

### 4.4 Patterns critiques
- **Webhook idempotency** : `WebhookLog @@unique([externalId, eventType])` + transaction `Serializable`.
- **Raw-body HMAC** : `await req.arrayBuffer()` AVANT tout `.json()` (sinon HMAC cassé).
- **Outbox pattern** : side-effects webhook → `enqueueOutbox(tx, event)` inside tx → drainé par cron 1m.
- **Advisory lock withdrawals** : `pg_advisory_xact_lock(hashtext(userId))` + Serializable → double-spend impossible.
- **Circuit breaker** : in-memory single-instance pour charges Bictorys (à remplacer par Redis-backed en multi-pod prod).
- **Rate limit** : global (IP) + per-email overlay (`rate-limit-by-email.ts`).

---

## 5. Modèles de données (237 modèles principaux)

### 5.1 Core
`User`, `Organization`, `OrganizationMember`, `OAuthAccount`, `AdminAction`, `VerificationCode`, `OnboardingProfile`, `EmailVerificationOtp`, `Notification`, `NotificationPreferences`, `FileUpload`, `EmailJob`, `OutboxEvent`, `WebhookLog`.

### 5.2 CRM & vente
`Contact`, `CrmCompany`, `ContactSmartList`, `ContactDocument`, `ContactBulkActionJob`, `TeamInvitation`, `SmartList`, `Pipeline`, `PipelineStage`, `Deal`, `Task`, `Form`, `FormSubmission`, `Campaign`, `Appointment`, `Dashboard`, `DashboardWidget`.

### 5.3 Automation
`Automation`, `AutomationRun`, `AutomationFolder`, `AutomationWorkflow`, `AutomationEnrollment`, `AutomationExecutionLog`, `AutomationGlobalSettings`.

### 5.4 Sites, funnels, blog
`Site`, `SitePage`, `SiteFolder`, `SiteDomain`, `SiteProject`, `SitePageProduct`, `BlogSite`, `Funnel`, `FunnelStep`, `FunnelPage`.

### 5.5 Paiements
`Order`, `Product`, `Transaction`, `Withdrawal`.

### 5.6 LMS & memberships
`Course`, `Module`, `Lesson`, `Quiz`, `QuizQuestion`, `Certificate`, `Membership`, `MembershipPlan`, `Learner`, `Enrollment`, `Progress`.

### 5.7 Clinique
`Admission`, `Encounter`, `Patient`, `Prescription`.

### 5.8 Social & communication
`SocialPost`, `SocialSequence`, `SocialChannel`, `Conversation`, `Message`, `SmsLog`, `SmsProvider`, `SmsRouting`.

### 5.9 AI Studio
`AIStudioProject`, `AIStudioFile`, `AIStudioVersion`, projets, chats, versions, deployments.

(Liste complète disponible via `grep -E '^model ' frontend/prisma/schema.prisma` — 237 entrées.)

---

## 6. Sécurité & conformité

### 6.1 Invariants
- Tous les endpoints mutants vérifient CSRF double-submit (`verifyCsrf(req)`).
- Tous les crons vérifient `Authorization: Bearer ${CRON_SECRET}`.
- Google OAuth refuse `email_verified !== true` (protection contre take-over par email non-vérifié).
- Clinical routes : `requireClinicalAuth(req)` sur les 10 endpoints (post-audit).
- SMS webhook : HMAC-SHA256 obligatoire (`SMS_WEBHOOK_SECRET`) sauf mode permissif explicite (post-audit).
- Bictorys webhook : HMAC + replay-window 60s + idempotency key.
- Upload : magic-byte validation contre `UPLOAD_ALLOWED_MIME` (jamais `File.type` seul).
- Cookies : `httpOnly` + `Secure` prod + `SameSite=Lax` + `COOKIE_PREFIX` namespace.
- 2 clés Bictorys distinctes : `BICTORYS_API_KEY` (charges) vs `BICTORYS_PRIVATE_KEY` (payouts).
- Admin mutations : `logAdminAction()` obligatoire → audit trail compliance.
- Précédence rôles app : `USER < ADMIN < SUPERADMIN` (seul SUPERADMIN change les rôles, refus démotion dernier SUPERADMIN).
- Précédence rôles org : `MEMBER < ADMIN < OWNER` (routes 404 aux non-membres).

### 6.2 Headers prod (vérifiés en live)
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `X-DNS-Prefetch-Control: off`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`

### 6.3 Audit sécurité (2026-12-08)
- 398 routes API protégées / 9 non protégées (toutes légitimes : health, readyz, webhooks publics, OAuth callback).
- 0 clé API exposée côté client, 0 secret dans Git.
- Multi-tenant isolé par `organizationId` + IDOR fixé marketplace (commit 5c23ac2).
- Signup enumeration-resistant (201 identique).
- Rate-limiting per-email + per-IP sur auth (login 10/15m, signup 5/h).

### 6.4 Conformité attendue
- RGPD : droit à l'oubli (suppression user cascade), export données (API dédiée à prévoir), `NotificationPreferences` opt-out.
- Fiscale Côte d'Ivoire (DGI) : module memberships gère dunning + conformité TVA.
- FHIR R4 : intake + audit conformes (lot5 clinique).

---

## 7. Intégrations tierces

| Type | Provider | Status |
|---|---|---|
| Hébergement | Vercel | ✅ Déployé |
| Base de données | Neon (PostgreSQL serverless) | ✅ Prod |
| Cache / KV / rate-limit | Upstash Redis | ✅ Prod |
| Email transactionnel | Resend | ✅ Intégré |
| Médias / CDN | Cloudinary | ✅ Intégré |
| Monitoring | Sentry | ✅ Intégré |
| OAuth | Google (arctic + PKCE) | ✅ Intégré (Github/Apple prévus) |
| Paiements W/Africa | Bictorys | ✅ Default |
| Paiements UEMOA | PayTech | ✅ Intégré |
| Paiements Mobile Money | Chariow | ✅ Intégré |
| Paiements international | Stripe | ✅ Intégré |
| Paiements CEMAC/UEMOA | Moneroo | ✅ Intégré |
| SMS / WhatsApp | WaSender + autres | ✅ Intégré |
| Calendrier | Google / Outlook via OAuth | ✅ Intégré |
| i18n | next-intl | ✅ 5 locales |

**Recommandations futures** :
- Real-time (live updates, chat, presence) → **Ably** (Vercel-friendly, token-based).
- Background jobs lourds → Upstash QStash ou outbox existant.

---

## 8. Spécifications non-fonctionnelles

### 8.1 Performance
- Fluid Compute Vercel (reuse d'instances, cold-start réduit).
- Rendering : SSR + Streaming (Node.js, pas Edge).
- Pages statiques pour landing (ISR possible).
- 300s timeout fonctions par défaut.
- Package size jusqu'à 5 GB (Fluid Compute Beta) → permet Prisma + grandes déps.

### 8.2 Scalabilité
- Horizontal via Vercel Fluid Compute.
- Base : Neon serverless (connection pooling via pgBouncer).
- Cache : Upstash Redis (sans connection pooling nécessaire).
- Crons : Vercel Cron (coordination multi-instance via `leader-lease.ts`).
- **Limitation connue** : CircuitBreaker Bictorys in-memory single-instance (à remplacer par Redis-backed).

### 8.3 Disponibilité
- Aucun single-point-of-failure applicatif (stateless).
- Neon : réplication managée.
- Vercel : edge network global.

### 8.4 Qualité
- `pnpm format && pnpm lint && pnpm typecheck && pnpm test` doit passer avant tout commit.
- 1 846 tests unitaires (185 fichiers).
- Pre-commit : husky + lint-staged + `--max-warnings=0` sur fichiers stagés.
- CI GitHub Actions (`.github/workflows/ci.yml`) : install → prisma generate → format check → lint → typecheck → test.
- Runtime enforcement test CI : chaque route `/api/**` doit déclarer `runtime = 'nodejs'`.

### 8.5 Internationalisation
- 5 locales : `fr` (défaut), `en`, `es`, `de`, `ar`.
- Routing locale-first via `next-intl` (toutes URLs : `/fr/...`, `/en/...`, …).
- Support RTL pour `ar`.
- Devises : XOF, XAF, USD, EUR (smallest unit integer, FCFA sans décimales).

---

## 9. Environnements et déploiement

### 9.1 Environnements
| Env | URL | Rôle |
|---|---|---|
| Production | https://syncrolum.vercel.app | Live prod |
| Preview (PR) | https://syncrolum-<sha>.vercel.app | Previews auto Vercel |
| Local dev | http://localhost:3000 | `pnpm dev` |

### 9.2 CI/CD
- Push → `main` : déclenche workflow `ci.yml` (test) + déploiement Vercel auto.
- Pull request : preview deployment Vercel auto.
- Prisma : `pnpm db:migrate:deploy` à la deploy prod.

### 9.3 Variables d'environnement critiques
Voir `frontend/.env.example` pour la liste complète. Groupes :
- Core : `DATABASE_URL`, `DIRECT_URL` (Neon), `JWT_SECRET`, `ENCRYPTION_KEY`, `COOKIE_PREFIX`, `CRON_SECRET`.
- Redis : `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
- Cloudinary : `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- Email : `RESEND_API_KEY`, `EMAIL_FROM`.
- OAuth : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`.
- Paiements : `BICTORYS_API_KEY`, `BICTORYS_PRIVATE_KEY`, `BICTORYS_WEBHOOK_SECRET`, `BICTORYS_WEBHOOK_REPLAY_WINDOW_MS`, `STRIPE_SECRET_KEY`, `PAYTECH_API_KEY`, `MONEROO_SECRET_KEY`.
- SMS : `SMS_WEBHOOK_SECRET`.
- Sentry : `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`.
- Withdrawal : `WITHDRAWAL_BALANCE_CHECK=1` (défaut ON).

---

## 10. Opérations

### 10.1 Observabilité
- Sentry : erreurs serveur / client / edge.
- Logs structurés avec `requestId` / `userId` / `route` via `withRequestContext()`.
- `x-request-id` header dans chaque réponse.
- Admin actions audités (`AdminAction` table).
- WebhookLog : traçabilité complète (externalId, eventType, status, body hash).

### 10.2 Dégradation gracieuse
- Providers manquants → routes retournent 503 ou 404 silencieux (pas de crash boot).
- `redis: Redis | null` → chaque call site gère le fallback.

### 10.3 Runbook
- Bootstrap premier SUPERADMIN : `pnpm db:make-superadmin <email>`.
- Migration Prisma : `pnpm db:migrate:deploy` (CI/prod) ou `pnpm db:migrate:dev` (local).
- Smoke test auth : `pnpm smoke:auth` contre `pnpm dev`.
- Logs Sentry : https://sentry.io (DSN configuré via env).

---

## 11. Tests et qualité

### 11.1 Couverture actuelle
- 1 846 tests unitaires verts / 1 846 (100 %).
- 185 fichiers de test.
- 0 erreur TypeScript.
- Build production : OK (1 066 pages statiques).

### 11.2 Types de tests
- **Unitaires** : services, helpers, validators, parsers (Vitest).
- **Shape tests** : `*-shape.test.ts` sous `src/lib/server/observability/` → tripwires architecturaux (runtime=nodejs, cron inventory, docs mentions legacy backend).
- **Harnesses manuels** : 30+ scripts `scripts/test-*.ts` pour vérifier composants/UI/tokens isolément.

### 11.3 Tripwires architecturaux (ne pas désactiver)
- `runtime-enforcement.test.ts` : fail si une route oublie `runtime = 'nodejs'`.
- `instrumentation-shape.test.ts` : Sentry init stays in `instrumentation.ts`.
- `next-config-clean.test.ts` : config propre.
- `schema-direct-url.test.ts` : DATABASE_URL vs DIRECT_URL cohérence.

### 11.4 Intégration (différée en v1)
- Pas de harness formel.
- UAT auth manuelle via `pnpm smoke:auth`.
- E2E à prévoir (Playwright pressenti pour futures itérations).

---

## 12. Design system

### 12.1 Headless par défaut
- `app/page.tsx` : `return null` par défaut — chaque fork design sa homepage.
- `app/layout.tsx` : Inter + `AuthProvider` + `ToastProvider` (logique uniquement).
- `app/globals.css` : `@import 'tailwindcss';` (Tailwind v4 zero-config).

### 12.2 Pack Syncrolum (livré)
- **Palette ivoire** : `#F4F1EA` (canvas), `#0E1512` (panel dark), `#1FD67A` (signature green).
- **UniversalBrandEnforcer** : garde-fou enforcement tokens sur toutes pages.
- **IvoryModuleFrame**, **IvorySkeletons**, **SyncrolumShell** : primitives UI.
- **SectorAwareSidebarSection** : navigation sector-aware (santé vs standard).

### 12.3 Composants majeurs (240 total)
- Admin : SuperAdminConsole, AdminSidebar, AdminSectionClient.
- Agency : AgencySidebar, AgencyTopBar.
- AI : AgentStudio, ContentAiView, AIStudioHomeClient.
- Brand : UniversalBrandEnforcer, IvoryShell, SmoothRouteLink.
- Clinical : ClinicalConsultationCockpit, WavePayTerminal.
- Part6 : CommunityChannelView, QuizBuilderEditor, MjmlEmailStudioEditor, SocialPlannerMultichannel, PricingDunningDgiView.
- Platform : PlatformLayout, PlatformSidebar.
- Settings : ApiKeysSettingsClient, LabsSettingsClient, TagsSettingsClient, SubAccountGeneralSettingsClient, phone/ManageNumbersTab.

---

## 13. Roadmap et livrables

### 13.1 Livré (2026-12-08)
- [x] Core auth + multi-tenant + admin.
- [x] 570 routes API implémentées.
- [x] 237 modèles Prisma migrés.
- [x] 14 crons Vercel actifs.
- [x] 5 providers paiement intégrés.
- [x] LMS + memberships + courses.
- [x] Clinique lot5 (FHIR-ready).
- [x] AI Studio (creation + deployment engines).
- [x] Social planner multi-canal.
- [x] Sécurité : HMAC, advisory-lock, CSRF, clinical auth, SMS HMAC.
- [x] Déployé prod Vercel avec headers de sécurité.
- [x] 1 846 tests verts, 0 erreur TS.

### 13.2 En cours
- Code WIP committé (9 commits sur cette session, ~400 fichiers).
- ESLint overrides pour unblock lint-staged (scripts, fichiers avec `any` legitime).

### 13.3 À venir (prévu)
- E2E Playwright.
- Redis-backed CircuitBreaker (multi-pod prod).
- Github/Apple OAuth providers.
- Ably integration (real-time).
- Vercel Schedules (migration from legacy crons).
- Vercel Queues + Workflows pour jobs lourds.
- Mobile apps (React Native pressenti).

---

## 14. Limitations connues

1. **CircuitBreaker Bictorys in-memory single-instance** : doit devenir Redis-backed pour multi-pod prod.
2. **Pas de harness E2E** : UAT manuelle via `pnpm smoke:auth`.
3. **Réconciliation Chariow pull** : dépend de la fréquence du cron (pas temps-réel).
4. **Scripts `scripts/test-*.ts`** : harnesses manuels, pas d'intégration Vitest (exécutés via node/ts-node).
5. **AI Studio sandbox** : single-user par sandbox-bundler, pas de multi-utilisateur concurrent dans un même sandbox.

---

## 15. Contraintes & règles métier (synthèse)

- **Jamais** mettre `runtime = 'edge'` sur une route (Prisma+bcrypt cassent).
- **Jamais** `prisma.notification.create` directement — toujours `createNotification(prisma, input)`.
- **Jamais** `await req.json()` avant hash HMAC d'un webhook.
- **Jamais** envoyer des amounts en décimal — toujours smallest currency unit entier.
- **Jamais** confondre `BICTORYS_API_KEY` (charges) et `BICTORYS_PRIVATE_KEY` (payouts).
- **Jamais** bypass l'advisory-lock sur withdrawal (double-spend).
- **Jamais** skip `logAdminAction()` sur une mutation admin.
- **Jamais** retry POST/PUT/PATCH/DELETE côté front — seul GET/HEAD peut retrier (évite duplicate charge).
- **Signup ne pose pas de cookies** — c'est `/verify-email` qui en pose après code 8-char Crockford.
- **OAuth Google refuse `email_verified !== true`** — strict.
- **Cron handlers vérifient Bearer CRON_SECRET** — pas d'exception.

---

## 16. Contacts & références

- **Dépôt** : https://github.com/nokokone/Syncrolum
- **Production** : https://syncrolum.vercel.app
- **Owner** : konenoko83@gmail.com
- **Documentation technique** : `CLAUDE.md`, `README.md`, `STATUS.md`, `WORKFLOW.md` à la racine.
- **Pruning features optionnelles** : `PRUNING.md`.
- **Pages de référence UI** : `examples/frontend-pages/` (11 pages copy/restyle freely).

---

**Fin du cahier des charges — v1.0**

Ce document reflète l'état de la plateforme au commit `fe0816e` (branche `main`, 2026-12-08). Il doit être maintenu à chaque release majeure. Les invariants des sections 4.4, 6.1 et 15 sont **non-négociables** : leur modification nécessite une revue sécurité dédiée.
