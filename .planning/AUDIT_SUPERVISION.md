# VOLET 5 — Audit supervision, résilience & coûts par tenant

> Scope: ce que le code de Syncrolum **mesure, journalise et répare tout seul** aujourd'hui, et ce qui manque pour tenir en production. Lecture seule — aucun changement de code applicatif dans ce volet avant ce rapport.
>
> Sujets explicitement renvoyés ici depuis les Volets 2 et 3 :
> - Observabilité (Sentry breadcrumbs, métriques Vercel) ([AUDIT_SECURITE.md:319](AUDIT_SECURITE.md))
> - Dead-letter queues, monitoring outbox ([AUDIT_SECURITE.md:319](AUDIT_SECURITE.md))
> - Coûts par tenant (SMS, email, IA) ([AUDIT_SECURITE.md:320](AUDIT_SECURITE.md))
> - CircuitBreaker Redis-backed ([AUDIT_SECURITE.md:259](AUDIT_SECURITE.md))
> - Tests de charge rate-limit ([VOLET3_E2E.md:67](VOLET3_E2E.md))

---

## TL;DR

Syncrolum a toute la **plomberie** de supervision en place (Sentry init 4 configs, helper `captureRouteError`, `withLease` Redis, `enforceOrgRateLimit`, outbox avec retries + status DEAD, probes `/health` + `/readyz`) mais **presque rien n'est branché**. La situation vue d'ops :

- **Sentry côté serveur capture 0 évènement en pratique** : 1 seul `Sentry.captureException` dans tout le code (le helper lui-même), personne ne l'appelle, et le `tracesSampleRate` par défaut vaut 0. Les crashes 500 se perdent.
- **6 crons sur 14 ne sont pas déclarés dans `vercel.json`** → campagnes email, social intelligence, rappels calendrier, social listening/trends, automations-tick **ne tournent jamais en prod**. Features mortes côté scheduler.
- **8 crons sur 14 n'utilisent pas `withLease`** → double-exécution possible sur Vercel multi-région.
- **`enforceOrgRateLimit` existe pour 4 buckets, appelé sur 2 routes seulement** (ai + upload). SMS et email envoyés depuis Syncrolum ne sont pas plafonnés par org → bomb tarif au premier token volé.
- **Pas de modèle `OrganizationUsage`** dans Prisma → impossible de produire un "coût par sous-compte". La feature annoncée dans le cahier des charges n'a pas de socle.
- **CircuitBreaker single-instance**, 2 call-sites (orders + syncrolum/payments/links) → dégradation payments non coordonnée entre pods (déjà connu).
- **Outbox DEAD** s'accumule silencieusement : pas de cron qui alerte, pas de requeue, pas de dashboard. Les événements financiers morts restent morts.
- **10 `log.error` réels** dans tout le codebase, **18 `console.error`** traînent encore → formatage non structuré, pas de redaction PII.

**Recommandation** — remédiation en 5 temps, du plus critique au moins :

1. **P0 Observabilité** : brancher `captureRouteError` sur les try/catch critiques (webhooks, payments, cron handlers) + activer un `tracesSampleRate` discret (0.05) en prod.
2. **P0 Scheduler** : ajouter les 6 crons manquants à `vercel.json` ou documenter qu'ils sont désactivés. **Les features associées sont actuellement en panne silencieuse.**
3. **P1 Résilience** : `withLease` sur les 8 crons sans lease + cron `outbox-dead-audit` (quotidien) qui lit les DEAD, émet une métrique et un event Sentry.
4. **P1 Coûts** : modèle `OrganizationUsage` + 4 call-sites d'incrément (SMS, email, AI tokens, upload bytes) + endpoint `/api/admin/usage` paginé.
5. **P2 Durcissements** : `CircuitBreaker` Redis-backed ; `enforceOrgRateLimit` sur les routes SMS / email send ; `metric()` Vercel sur les outcomes financiers ; readyz enrichi (backlog outbox + état du breaker).

**Effort chiffré** (bas de §8) : ~1.5 à 2 jours dev concentré, pas de breaking change applicatif.

---

## Méthode

1. Inventaire par grep des usages Sentry, `log.error`, `metric()`, `captureRouteError`, `withLease`, `enforceOrgRateLimit`.
2. Diff `vercel.json` ↔ `src/app/api/cron/*/route.ts` → orphelins / dangling.
3. Lecture des configs Sentry (`sentry.*.config.ts` + `instrumentation.ts`).
4. Lecture du breaker, du dispatcher outbox, du leader-lease.
5. Recherche de modèles `*Usage*` / `*Consumption*` dans `prisma/schema.prisma`.
6. Lecture des probes `/api/health` et `/api/readyz`.

Scripts: `scratchpad/scan-csrf.js` (hérité), `node -e` inline pour le diff vercel.json.

---

## F-S1 — Sentry capture = 0 en pratique (P0)

### Constat

Le helper [`captureRouteError(err, context)`](frontend/src/lib/server/sentry.ts:21) existe et fait exactement ce qu'il faut. Il est **appelé nulle part** dans le codebase (`grep -rn captureRouteError src` → seulement sa déclaration). Plus large : `grep -rn Sentry.captureException` retourne un seul match, celui du helper lui-même.

Les try/catch des routes critiques utilisent `log.error` (10 emplacements) ou `console.error` (18 emplacements) ou… rien (chaîne catch(e) swallow silencieux visible dans plusieurs fichiers). Tous ces chemins ne remontent **jamais** à Sentry.

`tracesSampleRate` par défaut = 0 dans les 3 configs ([sentry.client.config.ts:…](frontend/sentry.client.config.ts), [sentry.server.config.ts:…](frontend/sentry.server.config.ts), [sentry.edge.config.ts:…](frontend/sentry.edge.config.ts)) — sans override d'env `SENTRY_TRACES_SAMPLE_RATE`, zéro perf tracing, zéro profil, zéro span.

### Impact

- Les 500 non-tracés = diagnostic opérationnel 0. Un bug intermittent sur `/api/orders` ou `/api/webhooks/bictorys` reste invisible tant qu'un client ne gueule pas.
- Pas de corrélation requestId↔stack : le `withRequestContext` pose le `requestId` dans les logs mais pas dans Sentry (le wrapper n'ajoute pas de `Sentry.setTag('requestId', …)`).
- Les webhooks Bictorys / Stripe / lot5 échouent sans qu'on le sache côté plateforme — **on apprend la panne par les tickets client, pas par les alertes**.

### Remédiation (F-S1)

1. Ajouter un `Sentry.setTag` dans `withRequestContext` : `requestId`, `userId`, `organizationId` quand dispos.
2. Envelopper les try/catch des surfaces critiques avec `captureRouteError(err, { route })` :
   - `src/app/api/webhooks/**/route.ts` (6 endpoints)
   - `src/app/api/orders/route.ts`, `src/app/api/withdrawals/route.ts`
   - `src/lib/server/outbox/dispatcher.ts` (sur chaque échec non-DEAD)
   - `src/lib/server/payments/bictorys.ts`, `stripe.ts`
   - `src/app/api/cron/*/route.ts` (14 handlers)
3. Settings Sentry : pousser un défaut `SENTRY_TRACES_SAMPLE_RATE=0.05` dans `.env.example` prod + doc pour 0.0 en dev.
4. Tripwire test unitaire qui liste les `webhooks/**/route.ts` et exige la présence de `captureRouteError` (pattern I-01).

**Effort** : ~2h. Risque régression : nul.

---

## F-S2 — 6 crons jamais déclenchés en prod (P0)

### Constat

`vercel.json` liste 8 crons, mais `src/app/api/cron/` contient 14 handlers. Diff :

| Handler (disque) | Dans vercel.json ? |
|---|---|
| outbox-drain | ✅ */1 |
| email-queue-drain | ✅ */1 |
| automations-drain | ✅ */1 |
| social-publish-drain | ✅ */1 |
| verification-cleanup | ✅ 0 * * * * |
| order-expiration | ✅ */5 |
| webhook-log-purge | ✅ 0 0 |
| email-job-purge | ✅ 0 0 |
| **automations-tick** | ❌ ORPHELIN |
| **calendar-reminders** | ❌ ORPHELIN |
| **email-campaigns** | ❌ ORPHELIN |
| **social-intelligence** | ❌ ORPHELIN |
| **social-listening** | ❌ ORPHELIN |
| **social-trends** | ❌ ORPHELIN |

### Impact

Les 6 orphelins sont des endpoints HTTP exposés mais **jamais invoqués automatiquement** en prod. Features impactées :

- **email-campaigns** : les campagnes marketing programmées ne partent pas (le drain n'avance pas la queue des steps).
- **calendar-reminders** : les rappels RDV (SMS/email 24h avant / 1h avant) ne partent pas.
- **social-intelligence** / **social-listening** / **social-trends** : ingestion sociale morte, les tableaux de bord `social/intelligence-and-alerts` affichent des données figées à l'installation.
- **automations-tick** : les étapes "wait N minutes/hours" des workflows restent bloquées, contournant juste automations-drain.

### Remédiation (F-S2)

1. Ajouter les 6 entrées à `vercel.json` avec des schedules adaptés (suggérés) :
   ```
   automations-tick   */1 * * * *    (1 min — contrôle des wait)
   calendar-reminders */5 * * * *    (5 min — SMS/email RDV)
   email-campaigns    */5 * * * *    (5 min — steps de campagne)
   social-intelligence 0 */6 * * *   (toutes les 6h — ingestion lourde)
   social-listening   */15 * * * *   (15 min — flux temps-court)
   social-trends      0 */12 * * *   (toutes les 12h — analyses lourdes)
   ```
2. Cross-check avec le code de chaque handler : si un orphelin n'est plus utilisé, **le supprimer** plutôt que l'activer (pas de code mort).
3. Tripwire : scanner `vercel.json` vs `src/app/api/cron/` et échouer CI sur orphelin/dangling.

**Effort** : 30 min pour la décision activer-vs-supprimer × 6 + rédaction du tripwire.

**Décision requise** : pour chaque orphelin, le ré-activer ou le retirer ?

---

## F-S3 — 8 crons sans lease Redis (P1)

### Constat

```
withLease utilisé dans : outbox-drain, email-queue-drain, verification-cleanup,
                         order-expiration, webhook-log-purge, email-job-purge (6/14)

withLease ABSENT de   : automations-drain, automations-tick, calendar-reminders,
                         email-campaigns, social-intelligence, social-listening,
                         social-publish-drain, social-trends (8/14)
```

### Impact

Sur Vercel Hobby/Pro single-region : impact nul (invocation unique garantie). Sur Pro multi-region ou Enterprise : chaque région peut invoquer la même cron à la seconde près, double effet pour :
- **automations-drain** : double step automation, double email envoyé.
- **social-publish-drain** : double post Facebook/LinkedIn (bannissement possible).
- **email-campaigns** (si F-S2 activé) : double envoi.
- **calendar-reminders** (si F-S2 activé) : double SMS rappel.

### Remédiation (F-S3)

Envelopper le corps de chaque handler :
```ts
await withLease(redis, '<cron-name>', 60_000, async () => { … });
```
Nommer la lease = nom de la cron (déjà le pattern existant).

**Effort** : 10 min × 8 = ~1h30.

---

## F-S4 — Outbox DEAD invisible (P1)

### Constat

Dispatcher ([dispatcher.ts](frontend/src/lib/server/outbox/dispatcher.ts)) : `MAX_ATTEMPTS = 5`, backoff exponentiel `30s, 2m, 10m, 30m, 1h`. Au-delà → `status = 'DEAD'`, `lastError` stocké. **Aucune cron ne scan les DEAD** : `grep "DEAD" src/app/api/cron/*` ne hit que email-job-purge (sans rapport).

### Impact

- Événements financiers / notifications qui échouent 5× en 2h s'accumulent en DEAD. Pas d'alerte, pas de dashboard.
- Impossible de savoir si on a 3 DEAD/mois (normal) ou 300 DEAD/jour (régression silencieuse).
- Pas de replay operator (pas d'endpoint admin pour retrigger un DEAD après fix).

### Remédiation (F-S4)

1. **Nouveau cron `outbox-dead-audit`** (quotidien 06:00 UTC) :
   - `SELECT COUNT(*) FROM OutboxEvent WHERE status = 'DEAD' AND createdAt > NOW() - INTERVAL '24h'`
   - Si > seuil (env `OUTBOX_DEAD_ALERT_THRESHOLD`, défaut 10) → `Sentry.captureMessage('Outbox DEAD backlog', { level: 'error', extra: { count, topKinds } })`
   - Métrique `metric('outbox.dead_24h', count, {})`.
2. **Endpoint `POST /api/admin/outbox/requeue/[id]`** : SUPERADMIN only, réinitialise `status=PENDING`, `attempts=0`, `scheduledAt=now()`. Log via `logAdminAction` (invariant audit).
3. **Enrichir readyz** avec `outbox_backlog_pending` et `outbox_dead_24h` → monitor externe (UptimeRobot) peut alerter.

**Effort** : 3h (cron + endpoint + readyz + 1 test chacun).

---

## F-C1 — Pas de modèle `OrganizationUsage` (P1 — chantier)

### Constat

```
grep "^model (Usage|OrganizationUsage|Consumption|TenantUsage|UsageLog)" prisma/schema.prisma
→ (vide)
```

Rien. Aucun compteur persisté du nombre de SMS envoyés, emails envoyés, tokens IA consommés, Mo uploadés par organisation. Les crédits sont peut-être stockés ailleurs (plan `Subscription`), mais la **consommation** n'est mesurée nulle part.

`enforceOrgRateLimit` fait un comptage glissant Redis TTL 60s — ça empêche un burst, mais ça ne retient aucun totalisateur jour/mois.

### Impact

- Impossible de produire la feature "coût par sous-compte" annoncée au cahier des charges.
- Pas de garde-fou multi-timescale : on bloque 60 SMS/minute mais pas 10 000 SMS/jour (10K × 0.01 USD = 100 USD de brûle en 3h).
- Impossible de facturer à l'usage (overage, pay-as-you-go).

### Remédiation (F-C1)

Chantier modeste mais touche N endpoints. Proposition :

1. **Modèle Prisma** :
   ```prisma
   model OrganizationUsage {
     id             String   @id @default(cuid())
     organizationId String
     bucket         String   // 'sms' | 'email' | 'ai_tokens' | 'upload_bytes'
     count          BigInt   @default(0)
     costCentsXof   Int?     // facultatif, enrichi par un job de pricing
     period         String   // '2026-12-09' (daily) | '2026-12' (monthly)
     createdAt      DateTime @default(now())
     updatedAt      DateTime @updatedAt

     @@unique([organizationId, bucket, period])
     @@index([organizationId, period])
     @@index([bucket, period])
   }
   ```
2. **Helper `incrementUsage(orgId, bucket, delta)`** dans `src/lib/server/usage/`, upsert sur la clé composite.
3. **Call-sites à instrumenter** (incremental, 1 commit par surface) :
   - `src/lib/syncrolum/email/*` → `email` += 1 par send
   - `src/lib/syncrolum/sms/*` → `sms` += 1 par send
   - `src/lib/syncrolum/ai/execution-engine.ts` → `ai_tokens` += `response.usage.totalTokens`
   - `src/app/api/upload/route.ts` + `src/app/api/syncrolum/media/upload/route.ts` → `upload_bytes` += `file.size`
4. **Endpoint `GET /api/admin/usage?organizationId=&period=`** paginé.
5. **Guard par palier** : étendre `enforceOrgRateLimit` pour vérifier aussi un plafond jour/mois depuis `OrganizationUsage` (optionnel, phase 2).

**Effort** : 1 jour dev (Prisma migration + helper + 4 call-sites + endpoint admin + tests).

**Note** : ce chantier mérite potentiellement son propre volet (Volet 5.5 / Volet 6-A) si tu veux le séparer.

---

## F-S5 — CircuitBreaker single-instance (P2)

### Constat

[circuit-breaker.ts:11](frontend/src/lib/server/payments/circuit-breaker.ts) le dit explicitement :
> *"SCALING NOTE — single instance only. The state lives in the Node process memory."*

Appelé depuis 2 routes : `src/app/api/orders/route.ts:277` et `src/app/api/syncrolum/payments/links/route.ts:116`.

### Impact

Sur Vercel Functions (plusieurs sandboxes concurrents), chaque instance a son propre compteur. Si Bictorys tombe, instance A ouvre le breaker après 5 échecs, instance B continue à tenter pendant son propre comptage. Blast-radius : 4× le trafic utile vers un provider en panne, pas très graves tant que Bictorys limite déjà côté sortie, mais sale.

### Remédiation (F-S5)

Remplacer `InternalState.failures: number[]` par une liste glissante Redis (`ZADD` avec timestamps, `ZREMRANGEBYSCORE` pour purger). Garder l'API publique (`exec(fn)`, `getState()`, `name`) inchangée — les 2 call-sites n'ont pas à changer. Fallback mémoire quand `redis === null` (pattern déjà utilisé par `enforceOrgRateLimit`).

**Effort** : 2h + tests (le fichier a déjà `circuit-breaker.test.ts` → les cas existants doivent passer tels quels).

---

## F-S6 — Rate-limit par org sous-utilisé (P2)

### Constat

4 buckets définis (`sms`, `email`, `ai`, `upload`). Call-sites réels :

| Bucket | Route(s) | État |
|---|---|---|
| `ai` | syncrolum/ask-ai/chat | ✅ |
| `upload` | syncrolum/media/upload | ✅ |
| `sms` | — | ❌ aucun |
| `email` | — | ❌ aucun |

Les surfaces SMS/email envoyant depuis Syncrolum (campagnes, notifications, webhooks de rappel) ne passent **pas** par `enforceOrgRateLimit`.

### Impact

Un token API compromis sur `/api/syncrolum/conversations/threads/[id]/messages` peut spammer N clients WhatsApp/SMS en quelques secondes avant d'être repéré. Coût WaSender : plusieurs centaines d'euros par heure si rien ne stoppe.

### Remédiation (F-S6)

Ajouter l'appel `enforceOrgRateLimit(auth.organizationId, 'sms')` / `'email'` en tête des routes d'envoi :
- `src/app/api/syncrolum/conversations/threads/[id]/messages/route.ts` (SMS + email + WhatsApp)
- `src/app/api/syncrolum/conversations/snippets/test-email/route.ts`
- `src/app/api/syncrolum/emails/domains/[id]/verify/route.ts` (bucket `email`)
- `src/lib/syncrolum/email/smart-failover-router.ts` (côté send, pas côté route, mais la limite est côté appelant)

**Effort** : 1h pour identifier tous les call-sites + ajouter l'appel.

---

## F-S7 — `metric()` Vercel = 0 usage (P2)

### Constat

`grep "metric(" src` renvoie 0 match. Le repo tourne sur Next.js 16 / Vercel Functions ≥3.9 qui supporte les custom metrics [vercel-functions:metric()](https://vercel.com/docs/observability/custom-metrics). Zéro adoption.

### Impact

Les KPI opérationnels de base (orders.success, orders.circuit_open, outbox.processed, outbox.failed, ai.tokens_consumed) ne sont pas dans Observability. Diagnostic = grep dans les logs Vercel, avec le TTL de rétention Vercel (14 jours en Pro).

### Remédiation (F-S7)

1. Import `metric` conditionnel (no-op hors Vercel) dans `src/lib/server/metrics.ts`.
2. 6 points d'instrumentation à viser (progressif) :
   - `metric('order.created', 1, { provider })` dans `/api/orders`
   - `metric('order.circuit_open', 1, { provider })` quand `CircuitOpenError`
   - `metric('outbox.processed', count)` à chaque tick drain
   - `metric('outbox.dead', count)` sur nouveau DEAD
   - `metric('webhook.verified', 1, { provider })` par webhook validé
   - `metric('ai.request', 1, { model, latencyMs })` par appel IA
3. Tableau de bord Vercel Observability avec ces 6 metrics.

**Effort** : 2h + 1 commit par point (6 petits commits).

---

## F-S8 — Logger standardisation (P2)

### Constat

- 10 `log.error` propres (structured, avec context).
- **18 `console.error` qui traînent** dans `src/app/api/**` et `src/lib/server/**` — pas structured, pas redacted PII, pas de requestId.
- Mixte source de vérité.

### Impact

Les logs non structurés sont dilués dans Vercel. En cas d'incident, on cherche à la main. Le CLAUDE.md invariant "Signup is enumeration-resistant… cookies issued by /verify-email" repose sur un logger qui redacte le `email` — si quelqu'un fait `console.error('bad login', { email })`, on fuite en log.

### Remédiation (F-S8)

- Remplacer les 18 `console.error` par `log.error` (où `log = createLogger(scope)`).
- Tripwire : grep CI qui échoue sur `console\.(error|warn|log)` dans `src/app/api/**` et `src/lib/server/**` (hors fichiers `*.test.ts`).

**Effort** : 2h (18 remplacements + ajout du tripwire).

---

## §8 — Plan de remédiation chiffré

| Ticket | Action | Fichiers / routes | Effort | Risque régression |
|---|---|---|---|---|
| **F-S1** | Brancher `captureRouteError` + sampling + tripwire | ~20 routes | 2h | Faible |
| **F-S2** | Statuer sur 6 crons orphelins (activer / supprimer) | vercel.json + tripwire | 30 min + décisions | Nul (décision ops) |
| **F-S3** | `withLease` sur 8 crons sans coordination | 8 fichiers | 1h30 | Nul |
| **F-S4** | Cron `outbox-dead-audit` + endpoint admin requeue + readyz backlog | +2 routes + 1 endpoint | 3h | Faible |
| **F-C1** | Modèle `OrganizationUsage` + helper + 4 call-sites + endpoint admin | +1 modèle, +~6 fichiers | 1 jour | Moyen (migration Prisma) |
| **F-S5** | `CircuitBreaker` Redis-backed (API inchangée) | 1 fichier | 2h | Faible (tests existants doivent passer) |
| **F-S6** | `enforceOrgRateLimit` sur SMS/email send | 3-4 call-sites | 1h | Faible |
| **F-S7** | `metric()` Vercel sur 6 points chauds | 6 fichiers | 2h | Nul |
| **F-S8** | Remplacer 18 `console.error` + tripwire | 10-12 fichiers | 2h | Nul |

**Total chemin critique sans F-C1** : ~14h (P0+P1+P2 light). **Avec F-C1** : +1 jour → ~2.5 jours au total.

**Ordre d'exécution recommandé** :
1. F-S1 + F-S2 (observabilité + débloquer les features mortes) — P0 absolu.
2. F-S3 + F-S4 (résilience serverless) — P1.
3. F-S8 + F-S6 (hygiène logs + coûts SMS/email bornés) — rapide à shipper.
4. F-S5 + F-S7 (durcissement multi-pod + metrics) — P2.
5. **F-C1 en volet dédié** (modèle usage + dashboard admin) — ou en Volet 5.5.

---

## Ce que ce volet **n'a pas** audité

- **Load testing réel** (soumettre 10k req/s à `/api/syncrolum/ask-ai/chat`) — demande un harness k6/artillery + Redis staging, reporté au Volet 6 ou séparé.
- **Monitoring externe** (UptimeRobot/BetterUptime config) — c'est du DevOps, pas du code.
- **Backup/restore Neon** — déjà offert par le provider, pas un chantier dev.
- **Rotation secrets** — hors scope technique (process IAM).

---

## Prochaine étape

Attendre validation du §8 avant d'écrire du code. Décision à prendre en premier :
- **F-C1 inclus dans Volet 5 ou renvoyé à un Volet 5.5 / 6-A ?** C'est le chantier qui pèse 60% de l'effort total.
- **F-S2 — pour chaque cron orphelin : activer ou supprimer ?** 6 décisions ops à prendre (campaigns-email actif ? social-listening actif ? etc.).
