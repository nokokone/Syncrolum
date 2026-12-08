# Audit de sécurité — Mission Consolidation, Phase 1, Volet 2

**Date** : 2026-12-08
**Branche / commit** : `main` @ `41d452d`
**Périmètre** : audit en **lecture seule**, zéro modification de code
**Méthodologie** : revue statique du code, inventaire des routes (570), des modèles Prisma (237), des helpers d'authentification, des webhooks, des cookies, des CSRF, des CronSecret et de l'exposition client.

---

## 0. Classification de criticité

| Niveau | Définition | Action attendue |
|---|---|---|
| **CRITIQUE** | Exploitable à distance, sans auth, impact direct données / argent / vie privée | Correctif **avant** tout client payant |
| **ÉLEVÉ** | Exploitable avec conditions réalistes (compte, phishing CSRF, config manquante) | Correctif **avant** le passage multi-clients |
| **MOYEN** | Impact limité ou fenêtre d'exploitation étroite | Correctif planifié avant scale |
| **FAIBLE** | Défense en profondeur affaiblie | Dette à traiter dans l'itération suivante |
| **INFO** | Observation sans risque immédiat | Documentation / monitoring |

---

## 1. Résumé exécutif

| Dimension | Verdict |
|---|---|
| Fondations auth (JWT, bcrypt, tokenVersion, OAuth Google) | **Solides** |
| Isolation multi-tenant (CRM/marketplace) | **Solide côté syncrolum, trouée côté modules WIP** |
| Séparation SuperAdmin / OrgAdmin côté serveur | **Correcte** (6/6 routes `/api/superadmin/*` gardées, démotion dernier SUPERADMIN bloquée) |
| Webhooks | **4/5 OK** (Stripe, Bictorys, Mobile-Money, SMS strict) / **1 KO** (lot5/payments — pas de HMAC, confond webhook et session) |
| CSRF | **Impl correcte** mais **67 routes mutantes** sans appel `verifyCsrf`, dont `/api/superadmin/ai-studio/*` |
| Rate-limit | **20/450 routes mutantes** couvertes — gap de résilience |
| Secrets client | **Aucun** (3 NEXT_PUBLIC non sensibles) |

**Décision** : Syncrolum n'est **PAS prêt pour clients payants multi-tenants**. Les correctifs critiques et élevés doivent précéder l'onboarding.

**Nombre de constats** : 18 (3 critiques, 6 élevés, 5 moyens, 3 faibles, 1 info).

---

## 2. Constats CRITIQUES (3)

### C-01 — `requireClinicalAuth` n'authentifie pas réellement l'utilisateur
**Impact** : les 11 endpoints `/api/clinical/*` et `/api/lot5/clinical/*` (données médicales, FHIR, paiements santé) acceptent **n'importe quelle valeur** de cookie comme "auth valide".

**Preuve** — `src/lib/clinical/api-helpers.ts:19-32` :
```ts
export function requireClinicalAuth(req: NextRequest): NextResponse | null {
  const access = req.cookies.get(`${cookiePrefix}-token`)?.value
    || req.cookies.get('syncrolum-token')?.value
    || req.cookies.get('app-token')?.value;
  if (!access) return NextResponse.json({ ... UNAUTHENTICATED ... }, { status: 401 });
  return null;  // ← PASSE SI UNE VALEUR QUELCONQUE EST PRÉSENTE
}
```
Il n'y a **aucun appel** à `verifyToken(access)`, aucune vérification signature/expiration/tokenVersion.

**Scénario d'exploitation** :
```http
GET /api/clinical/admissions HTTP/1.1
Cookie: syncrolum-token=x
```
Retourne la liste des admissions (données médicales).

**Correctif** : remplacer par un appel qui délègue à `verifyToken()` + relecture DB — ou, mieux, réutiliser `requireAuth` du middleware standard.

**Comparaison avec `requireAuth` standard** (`src/lib/server/middleware/index.ts:49-80`) : celui-ci vérifie la signature JWT, l'expiration, l'existence de l'utilisateur et le `tokenVersion`. C'est le niveau attendu.

---

### C-02 — `/api/workspaces` : liste + création de workspaces sans aucune auth
**Impact** : énumération et création non authentifiée d'organisations/workspaces.

**Preuve** — `src/app/api/workspaces/route.ts:96-194` :
```ts
export async function GET() {                 // ← Aucun req, aucune auth
  ... prisma.workspaceAccount.findMany({...}) // retourne TOUS les workspaces
}
export async function POST(req: NextRequest) {// ← Aucune auth
  const body = await req.json();
  ... prisma.workspaceAccount.create({ data: {...} })
}
export async function PATCH(req: NextRequest) {// ← Aucune auth
  ...
}
```

**Scénario d'exploitation** : énumération complète du catalogue tenant, création d'un workspace empoisonné avec `isFavorite: true` qui remontera dans l'UI d'autres comptes.

**Correctif** : passer par `requireUserAndOrg(req)` comme toutes les routes `/api/syncrolum/**`.

---

### C-03 — `/api/webhooks/lot5/payments` confond webhook et endpoint authentifié
**Impact** : l'endpoint webhook de réception des paiements santé lot5 **demande une session utilisateur** (via `requireClinicalAuth`), mais :
- Les webhooks des providers Mobile Money n'ont **pas** de cookie → l'intégration est **cassée** (ou alors) ;
- Et comme `requireClinicalAuth` est bypassable (voir C-01), **n'importe qui** peut poster un webhook de paiement fictif avec `Cookie: syncrolum-token=x`.

**Preuve** — `src/app/api/webhooks/lot5/payments/route.ts` → re-export vers `src/app/api/clinical/payments/route.ts` qui utilise `requireClinicalAuth(req)`.

**Correctif** : traiter comme un webhook (HMAC-SHA256 header-based, raw-body, idempotency) — jamais comme un endpoint utilisateur.

---

## 3. Constats ÉLEVÉS (6)

### E-01 — Crons sans CRON_SECRET en dev se transforment en endpoints publics
**Impact** : deux crons (`calendar-reminders`, `email-campaigns`) utilisent le pattern :
```ts
if (cronSecret && authHeader !== `Bearer ${cronSecret}`) { return 401; }
```
Si `CRON_SECRET` **n'est pas défini**, la condition est courte-circuitée et **n'importe qui** peut déclencher le cron (spam campagnes email, DOS DB).

**Preuve** — `src/app/api/cron/calendar-reminders/route.ts:9-12` et `src/app/api/cron/email-campaigns/route.ts:9-12`.

**Correctif** : refuser par défaut si `CRON_SECRET` absent (fail-closed). Introduire un helper `verifyCronSecret(req)` partagé et obligatoire (12 autres crons utilisent déjà ce pattern — 2 sont hors norme).

---

### E-02 — `/api/social/intelligence-and-alerts` et `/api/social/posts` : IDOR tenant complet
**Impact** : CRUD de la veille sociale et des publications programmées **sans auth**, le `workspaceId` est accepté tel quel en query parameter.

**Preuve** — `src/app/api/social/intelligence-and-alerts/route.ts:48-87` :
```ts
const workspaceId = req.nextUrl.searchParams.get('workspaceId') || undefined;
...
where: workspaceId ? { workspaceId } : undefined,
```
**Scénario** : `GET /api/social/intelligence-and-alerts?workspaceId=SUB-9042` retourne la stratégie social-listening d'une autre organisation. `POST` crée une alerte pour un workspace non possédé.

**Correctif** : obligatoire — `requireUserAndOrg(req)` + `userHasOrgAccess(userId, workspaceId)` avant toute lecture/écriture.

---

### E-03 — 67 routes mutantes sans `verifyCsrf`, dont toutes les `/api/superadmin/ai-studio/*`
**Impact** : défense en profondeur affaiblie. Le `SameSite=Lax` sur le cookie JWT bloque la plupart des attaques CSRF POST cross-site, mais :
1. Un attaquant XSS sur le domaine (même contenu site cliente compromise) peut poster sans token CSRF puisque la route ne le vérifie pas.
2. Les cookies `agency-mode` et `active-org` sont `httpOnly: false` (lisibles par JS) et `SameSite=Lax` — vol par XSS simple.

**Liste partielle des routes concernées** :
- **SuperAdmin** : `/api/superadmin/ai-studio/{config,quotas,templates,tenants/[id]}` (PATCH)
- **Clinical** : `/api/clinical/{contacts,encounters,fhir/audit,intake,invoices,opportunities,payments,payouts,prescriptions}` (POST)
- **Onboarding** : `/api/syncrolum/onboarding/{complete,password,resend-otp,signup,step,update-email,verify-email}` (POST)
- **Agency context** : `/api/syncrolum/agency/context/switch` (POST — manipule le cookie `active-org`)
- **Workspace** : `/api/workspaces` (POST/PATCH)
- **Social** : `/api/social/{posts,intelligence-and-alerts}` (POST)

**Correctif** : audit route par route — appliquer `verifyCsrf(req)` ou passer par un helper qui le fait (`requireUserAndOrg` par défaut).

---

### E-04 — `verifyCsrf` passe silencieusement si le cookie CSRF n'existe pas
**Impact** : si un utilisateur n'a jamais complété le flow de connexion (donc pas de cookie `-csrf`), **n'importe quelle valeur** dans l'en-tête `x-csrf-token` passe la vérification.

**Preuve** — `src/lib/server/auth.ts:264-276` :
```ts
const cookieToken = req.cookies.get(CSRF_COOKIE_NAME)?.value || ...;
if (cookieToken) {                      // ← Si absent, pas de check
  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);
  if (...!timingSafeEqual(cookieBuf, headerBuf)) return 403;
}
return null;                            // ← Passe
```

**Scénario** : attaque CSRF ciblant un utilisateur non connecté (compte visiteur, invitation en cours, flow onboarding) qui n'a pas encore reçu le cookie CSRF.

**Correctif** : si `cookieToken` est manquant, refuser (403) — c'est la sémantique attendue du double-submit.

---

### E-05 — `/api/webhooks/sms` : mode permissif si `SMS_WEBHOOK_SECRET` non défini
**Impact** : en prod, si l'env var est oubliée, les webhooks SMS sont acceptés sans HMAC → spoofing complet (faux SMS entrants attribués à des numéros arbitraires).

**Preuve** — `src/app/api/webhooks/sms/route.ts:31-34` :
```ts
const secret = process.env.SMS_WEBHOOK_SECRET;
if (!secret) {
  log.warn('SMS webhook received without SMS_WEBHOOK_SECRET — permissive mode');
  return { ok: true };                    // ← PASS
}
```

**Correctif** : fail-closed par défaut en prod (`NODE_ENV === 'production'` ⇒ refuser). Garder mode permissif uniquement si `SMS_WEBHOOK_PERMISSIVE=1` **explicite**.

---

### E-06 — Rate-limit absent sur 95 % des routes mutantes
**Impact** : seules ~20 des 450 routes POST/PUT/PATCH/DELETE ont un rate-limit explicite. Les 430 autres sont ouvertes à :
- **DOS applicatif** (coût DB/CPU),
- **Enumeration** (ex. `GET /api/syncrolum/opportunities/import/sample` est OK mais `POST /api/syncrolum/forms/[id]/submissions` est un vecteur de spam leads).
- **Coût incontrôlé** sur providers facturés (SMS, emails, IA).

**Correctif** : ajouter un rate-limit **par organisation** (plafond mensuel SMS/email/IA, pas seulement par IP) — couvre aussi le **constat #6** du conseil utilisateur (maîtrise des coûts).

---

## 4. Constats MOYENS (5)

### M-01 — Cookies `active-org` et `agency-mode` lisibles par JS
`httpOnly: false` sur les deux cookies de routage de privilège. Un XSS sur une page cliente (site de vente, portail apprenant) peut lire et modifier le contexte d'organisation côté client. Le serveur revérifie via `userHasOrgAccess`, mais l'UI/UX peut être subvertie.

**Correctif** : passer `httpOnly: true` et lire le contexte via un endpoint `/api/me/context` côté client.

---

### M-02 — Fallback hardcodé `loc_abj_med_01` dans `resolveLocation`
`src/lib/clinical/api-helpers.ts:56-70` : si la table `locationAccount` n'existe pas ou que le header `x-location-id` est absent, renvoie une **Clinique fictive** avec `isActive: true`. Combiné avec C-01, ouvre une porte à de la création de données médicales attribuées à une clinique fantôme.

**Correctif** : supprimer le fallback, refuser (404) quand aucune location valide.

---

### M-03 — 86 routes sans aucun garde-fou standard
Au-delà des 20 routes publiques légitimes (auth, public/*, health, readyz, webhooks, cron, OAuth callbacks, short-URL `/t/[shortCode]`, pay-redirect avec allow-list), il reste **~15 routes** à requalifier :
- `/api/contact` (formulaire contact — rate-limit léger seulement, pas de captcha)
- `/api/syncrolum/opportunities/import/sample` (CSV sample — OK)
- `/api/syncrolum/sites/templates/apply` (re-export d'une route interne — vérifier le parent)
- `/api/syncrolum/calendars/public/*` + `/api/syncrolum/service-menus/public/*` (publics par design — OK)

**Correctif** : ajouter un commentaire d'intent `// INTENTIONALLY PUBLIC: ...` au top de chaque route réellement publique, et faire échouer le tripwire CI pour toute route non commentée.

---

### M-04 — Modèles Prisma sans `organizationId` direct (39 modèles)
Certains modèles enfants n'ont pas de colonne `organizationId` et dépendent de la portée du parent dans toutes les requêtes. Risque : une requête `prisma.lessonProgress.findMany({ where: { userId } })` cross-tenant si elle oublie de scoper.

**Modèles à risque** (sous-ensemble) : `LedgerEntry`, `DocumentChunk`, `AgentKnowledgeAccess`, `LessonProgress`, `EmailCampaignRecipient`, `OpportunityBulkImportRow`.

**Correctif** : revue ciblée des routes qui lisent/écrivent ces modèles. Ajouter `organizationId` directement quand le join parent est coûteux ou souvent oublié.

---

### M-05 — `pay-redirect` : allow-list qui mérite relecture
L'allow-list d'hostnames (pay.wave.com, pay.bictorys.com…) doit être validée. Risque d'open redirect si un hostname de l'allow-list expose lui-même un open redirect.

**Correctif** : relecture annuelle de la liste + ajout d'un header `X-Robots-Tag: noindex` sur la réponse 302.

---

## 5. Constats FAIBLES (3)

### F-01 — `requireAgency` grep retourne 0 occurrence
Aucun helper `requireAgency` dédié n'existe ; la logique agence passe par `requireUserAndOrg` + `kind === 'SUB_ACCOUNT'` + `allowedSubAccountIds`. C'est fonctionnel mais la sémantique "mode agence" est implicite — un lecteur de code peut la manquer.

**Correctif** : extraire un helper `requireAgencyOrOrg` avec documentation explicite.

---

### F-02 — Origin / Referer check faillible derrière reverse-proxy
`verifyCsrf` lit `req.headers.get('host') || req.headers.get('x-forwarded-host')`. Si le reverse-proxy ne strippe pas `x-forwarded-host`, un attaquant peut injecter sa propre valeur.

**Correctif** : documenter la config Vercel (strippe par défaut) et faire un test runtime qui échoue si `x-forwarded-host` ne correspond pas à l'hôte attendu.

---

### F-03 — CircuitBreaker Bictorys in-memory single-instance
Déjà documenté dans CLAUDE.md. Impact sécurité : en multi-pod, un provider down peut saturer les workers avant que le breaker ne s'ouvre, causant retries et potentiellement doubles charges côté provider.

**Correctif** : passer à un breaker Redis-backed. Reporté à la phase résilience (volet 4).

---

## 6. Observations (1)

### I-01 — Surface importante, visibilité moyenne
570 routes, 237 modèles, 240 composants. La surface d'audit dépasse ce qu'un humain peut couvrir manuellement avec confiance. **Recommandation forte** : introduire un test "tripwire" qui vérifie à chaque PR :
- Chaque nouvelle route sous `/api/` qui n'est pas dans `/public/` ou `/webhooks/` ou `/auth/` ou `/cron/` **doit** importer l'un des helpers d'auth (`requireAuth`, `requireUserAndOrg`, `requireAdmin`, `requireSuperadmin`, `requireOrgRole`).
- Chaque route mutante **doit** appeler `verifyCsrf` ou passer par un helper qui le fait.
- Chaque route sous `/webhooks/` **doit** appeler un helper de vérification signature.
- Chaque route sous `/cron/` **doit** appeler `verifyCronSecret`.

Ce tripwire doit s'appuyer sur une regex ou un parseur AST. Il complète (mais ne remplace pas) la revue manuelle.

---

## 7. Synthèse par volet du conseil utilisateur

| Volet conseil | État actuel | Constats associés | Priorité |
|---|---|---|---|
| **Secret SMS prod** | KO si env var absente | E-05 | ÉLEVÉ |
| **Auth multi-tenant Clinical** | KO (cookie-only, non vérifié) | C-01 | **CRITIQUE** |
| **CSRF** | OK sur impl, trouée sur usage (67 routes) | E-03, E-04 | ÉLEVÉ |
| **IDOR** | OK sur marketplace/syncrolum, KO social/workspaces | C-02, E-02 | **CRITIQUE** |
| **Webhooks** | OK stripe/bictorys/mobile-money, KO lot5/payments | C-03 | **CRITIQUE** |
| **Séparation SuperAdmin/OrgAdmin** | OK serveur (helpers + 404 non-membre + CF-09) | — | OK |
| **Coûts par tenant** | Non mesuré par défaut, rate-limit absent | E-06 | ÉLEVÉ |

---

## 8. Plan de correction recommandé (ordre d'exécution)

1. **C-01** — réécrire `requireClinicalAuth` pour appeler `verifyToken()` + relecture DB. 1 fichier, test unitaire déjà présent.
2. **C-02** — ajouter `requireUserAndOrg` sur `/api/workspaces` GET/POST/PATCH. 1 fichier.
3. **C-03** — scinder `/api/webhooks/lot5/payments` du path authentifié : nouvelle implémentation HMAC-SHA256 avec raw-body + idempotency.
4. **E-01** — refuser les deux crons en `fail-closed` si `CRON_SECRET` absent.
5. **E-02** — migrer `/api/social/*` vers `requireUserAndOrg`.
6. **E-05** — fail-closed SMS webhook en prod.
7. **E-04** — corriger la logique CSRF double-submit (refuser si cookie absent).
8. **E-03** — audit systématique des 67 routes mutantes sans CSRF ; ajouter l'appel ou migrer vers un helper qui le fait.
9. **E-06** — rate-limit par organisation sur les actions à coût externalisé (SMS, email, IA, uploads).
10. **I-01** — tripwire CI anti-régression.
11. **M-01 → M-05**, **F-01 → F-03** — dans l'itération suivante.

**Estimation** (ordres de grandeur, revue indicative) :
- C-01 à C-03 : ~1 journée dev + revue.
- E-01 à E-06 : ~2 jours.
- I-01 (tripwire) : ~0,5 jour.
- Audit manuel E-03 (67 routes) : ~2 jours.

**Total consolidation sécurité pré-production** : **5 à 6 jours de travail concentré**, à faire **avant** d'ouvrir à des clients payants.

---

## 9. Hors périmètre de ce volet

Les sujets suivants relèvent des volets 3 à 6 de la mission :

- **E2E réels** (volet 3) : prouver que les parcours critiques (signup → paiement → facture) fonctionnent de bout en bout.
- **Supervision / résilience** (volet 5) : alertes Sentry, dead-letter queues, monitoring outbox.
- **Coûts par tenant** (volet 5) : mesure consommation SMS/email/IA, marge par org.
- **UX & docs** (volet 6) : parcours mobile, docs opérationnelles non-dev.

---

## 10. Livrable

- **Fichier** : `.planning/AUDIT_SECURITE.md` (ce document).
- **Commits** : aucun (audit en lecture seule).
- **Décision requise** : validation du plan de correction (§8) **avant** toute modification de code.

---

**Fin du rapport — Volet 2 Sécurité**

*Rapport rédigé le 2026-12-08. Reflète l'état au commit `41d452d`. La re-exécution de l'audit après correctifs validera l'efficacité des remédiations avant de passer au volet 3 (E2E).*
