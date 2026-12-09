# SasPay — brief d'intégration

**Source** : doc officielle fetchée le 2026-12-09 via le browser pane intégré, pages `/llms.txt`, `/ai/agents-md`, `/api-reference/introduction`, `/api-reference/payments/softpay`, `/api-reference/payments/checkout-create`, `/api-reference/webhooks`.
**OpenAPI** : https://docs.saspay.me/api-reference/openapi.json (source de vérité quand il y a un doute — à ne pas s'écarter).
**Statut** : brief pour le futur chantier Saspay adapter, pas d'implémentation faite.

---

## 1. Ce qu'est SasPay

API REST unifiée pour **encaissement** (Mobile Money + carte + crypto + virement bancaire au Nigeria) et **retraits / payouts** (Mobile Money) en Afrique de l'Ouest et du Centre (UEMOA + CEMAC + Nigeria).

- **Base URL live** : `https://api.saspay.me/api/v1`
- **Base URL sandbox** : `https://sandbox-api.saspay.me/api/v1`
- Deux comptes **totalement séparés** (bases distinctes, clés distinctes). `sk_live_...` vs `sk_test_...`.
- Une seule API couvre tous les réseaux ; SasPay choisit la gateway.

Réseaux documentés (via `network` dans les requêtes) — `mtn_bj`, `moov_bj`, `orange_ci`, `orange_bf`, `coris_bj`, `wizall_sn`, `allbanks_ng` (virement bancaire NG), `wave`, `djamo`, `card`, `crypto`. Le référentiel complet est côté `/api-reference/reference/countries` + `/networks`.

---

## 2. Authentification

```http
Authorization: Bearer sk_live_xxxxxxxxxxxxxxxxxxxx
```

- **Clé secrète unique** — pas de split publique/privée comme Stripe.
- Côté backend UNIQUEMENT. Jamais dans un bundle client.
- Rotation : dashboard SasPay → Développeur.

---

## 3. Deux flux d'encaissement

### 3.1 Softpay — paiement direct push / redirect (`POST /payments/softpay/`)

Le meilleur flux pour une UX "pay now". Body :

```json
{
  "amount": "2500.00",       // string décimal, PAS de float
  "currency": "XOF",         // XOF | XAF | NGN | USD ...
  "country": "BJ",
  "description": "Abonnement mensuel",
  "customer": {
    "email": "client@example.com",
    "first_name": "Awa",
    "last_name": "Sossou",
    "phone": "+22997505050"
  },
  "network": "mtn_bj",
  "return_url": "https://votre-site.com/merci"  // OBLIGATOIRE pour card/crypto
}
```

Header **`Idempotency-Key: <uuid>`** OBLIGATOIRE côté nous (sinon un retry réseau ouvre un 2ème push).

**Réponse 201** (3 formes possibles, à tester dans cet ordre) :

```json
{
  "message": "Payment pushed successfully",
  "id": "9c3f2a10-...",
  "status": "PENDING",
  "checkout_url": "",           // ← si NON vide : rediriger le client ICI
  "bank_transfer": {            // ← pour allbanks_ng seulement
    "bank_name": "...",
    "account_number": "...",
    "amount_expected": "...",
    "expires_at": "..."
  }
}
```

**Logique d'orchestration côté client** :
1. `bank_transfer` présent → afficher le RIB virtuel, poller `GET /payments/{id}/`.
2. Sinon `checkout_url` non vide → `window.location.href = checkout_url` (Wave, Orange, Djamo, card, crypto).
3. Sinon → push direct sur le téléphone, afficher `instructions`, poller.

### 3.2 Hosted Checkout Session (`POST /checkout-sessions/`)

Variante "page de paiement SasPay" sans choix de réseau en amont. Plus simple, moins précis.

```json
{
  "amount": "5000.00",
  "currency": "XOF",
  "description": "Facture #1042",
  "customer_email": "client@example.com",
  "customer_name": "Awa Sossou",
  "return_url": "https://votre-site.com/merci",
  "country": "BJ"            // optionnel
}
```

Réponse 201 → `checkout_url: "https://pay.saspay.me/checkout/kZ2v9rT4bQxL8mNpYw=="` → rediriger.

**⚠ Pas de support `Idempotency-Key`** sur cet endpoint. Un double-clic crée 2 sessions (sans débit tant que pas payé — safe).

`return_url` : redirect auto 3s après succès uniquement. **Jamais sur un échec** — prévoir côté client.

### 3.3 Vérification canonique (`GET /payments/{payment_id}/verify/`)

**C'est le seul endpoint à écouter pour livrer un produit / activer un abo** (règle n°1 du AGENTS.md officiel). Un webhook non vérifié peut mentir. Vérification = pull depuis notre backend avec la clé secrète.

Status possibles sur l'enveloppe : `PENDING` → `SUCCESS` | `FAILED` | `CANCELLED`.

---

## 4. Retraits / payouts (`POST /payouts/initialize/`)

Pour transférer de l'argent à un bénéficiaire Mobile Money (utile côté Syncrolum pour les withdrawals utilisateurs).

**⚠ IP whitelist OBLIGATOIRE** côté SasPay (sinon `403 ip_not_whitelisted`). Configurer dans le dashboard les IP de sortie Vercel. Vercel = plage dynamique → selon doc Vercel, il faut probablement passer par un proxy à IP fixe (chantier à part).

`Idempotency-Key` obligatoire.

Vérification : `GET /payouts/{payout_id}/verify/`.

---

## 5. Webhooks

### 5.1 Événements catalogués

| Event | Déclenchement |
|---|---|
| `transaction.created` | Transaction initiée (payin ou payout) |
| `transaction.success` | ✅ **Le signal qu'on écoute pour marquer l'order PAID** |
| `transaction.failed` | Échec |
| `transaction.cancelled` | Annulation |
| `settlement.*` | Retraits — "payload non garanti pour l'instant, à surveiller" (dit par la doc elle-même) |
| `wallet_transfer.*` | Transferts interwallet |
| `webhook.test` | Test manuel depuis dashboard |

### 5.2 Format

Enveloppe uniforme : `{ "event": "transaction.success", "data": { ... } }`.

**Headers envoyés par SasPay** :

```http
X-Webhook-Signature: <hex sha256 HMAC lowercase>
X-Webhook-Timestamp: <unix seconds>
X-Webhook-Event: transaction.success
Content-Type: application/json
```

### 5.3 Vérification signature — CRITIQUE pour notre `webhook/handler.ts`

Algorithme :

```js
signed = `${timestamp}.${rawBody}`
expected = hmacSha256Hex(signed, signingSecret)
compare timingSafeEqual(expected, X-Webhook-Signature)
```

**Le body doit rester le raw buffer** (byte-identical) — jamais rejoué via `JSON.parse → JSON.stringify`. Ça colle **exactement** à notre invariant CLAUDE.md : "Webhook handlers read the raw body via `await req.arrayBuffer()` BEFORE JSON parse".

**Tolérance d'âge** : rejeter si `|now - timestamp| > 300` secondes (replay-protection).

**Secret non ré-affichable** — visible UNE SEULE FOIS à la création (dashboard uniquement). Si perdu → rotation. Stocker dans `SASPAY_WEBHOOK_SECRET` dès création.

### 5.4 Fiabilité

- **5 tentatives** : immédiat, +30s, +5min, +30min, +2h.
- Timeout 15s par tentative.
- Après 5 échecs → `FAILED` définitif, renvoi manuel depuis dashboard SasPay uniquement.
- → **Notre outbox pattern reste indispensable** côté nous (idempotence + dedup `WebhookLog @@unique([externalId, eventType])`) : SasPay retente, on peut recevoir plusieurs copies.

### 5.5 Création — **uniquement via dashboard**

Pas d'endpoint API pour créer/modifier/supprimer un webhook ni ses subscriptions. CRUD = dashboard. La clé API peut seulement **lister**.

Conséquence : onboarding opérationnel = "créer le webhook dans SasPay dashboard et pointer vers `https://syncrolum.io/api/webhooks/saspay`". Mettre ça dans la doc d'install du fork.

---

## 6. Idempotence (header global)

| Endpoint | `Idempotency-Key` |
|---|---|
| `POST /payments/softpay/` | **Obligatoire côté nous** (retry = double push sinon) |
| `POST /payouts/initialize/` | Obligatoire |
| `POST /wallet-transfers/` | Obligatoire |
| `POST /payments/{id}/retry/` | Obligatoire |
| `POST /checkout-sessions/` | **Non supporté** (sans danger : pas de débit avant paiement) |

Règle : 1 UUID par **intention logique**, même UUID pour tous les retries de cette tentative, nouveau UUID pour une nouvelle intention. Réutiliser avec un body différent → `409 Conflict`.

---

## 7. Limite de débit & codes HTTP

- **300 req/min par compte** par défaut. Au-delà → `429`.
- `400` body invalide · `401` clé manquante/expirée · `403` ressource pas à vous / IP non-whitelistée · `404` · `409` conflit idempotence/état · `410` session expirée · `422` validation (ex. `prepayment_otp_missing`) · `429` throttle.

Format erreur stable :

```json
{ "success": false, "error": { "message": "...", "code": "insufficient_balance" }, "code": 422 }
```

ou erreur de validation :

```json
{ "success": false, "error": { "amount": ["..."], "customer": { "phone": ["..."] } }, "code": 400 }
```

Côté `api()` wrapper, on map ça sur `ApiError.code` comme on l'a déjà fait pour Bictorys.

---

## 8. Mapping sur le `PaymentProvider` existant

Ce qu'on a côté [bictorys.ts](frontend/src/lib/server/payments/bictorys.ts) :

```ts
interface PaymentProvider {
  charge(args): Promise<{ externalId, status }>;
  verifyWebhook(rawBody, headers): boolean;
  getStatus(externalId): Promise<{ status }>;
}
```

Mapping Saspay :
- `charge` → `POST /payments/softpay/` (préféré) ou `POST /checkout-sessions/` (fallback). Renvoie `{ externalId: id, status: 'PENDING', checkoutUrl }`.
- `verifyWebhook` → HMAC-SHA256 sur `${X-Webhook-Timestamp}.${rawBody}`, timingSafeEqual + check 300s.
- `getStatus` → `GET /payments/{id}/verify/`. Mapper `SUCCESS` | `FAILED` | `CANCELLED` | `PENDING`.

---

## 9. Pièges connus (section "reality check")

1. **Montants en chaînes décimales** (`"2500.00"`), pas en integer. ⚠ Contredit notre invariant CLAUDE.md "payment amounts = integer smallest unit" — pour SasPay on fait la conversion dans l'adapter. On stocke en int côté nous, on sérialise `(amount / 100).toFixed(2)` à la sortie, on parse en entier au retour.
2. **`checkout_url` optionnel** — tester les 3 branches (bank_transfer / checkout_url / push direct).
3. **Pas d'API pour créer un webhook** — étape d'onboarding manuelle, à documenter dans le README fork.
4. **Secret webhook non ré-affichable** — capturer lors de la création, le perdre = rotation forcée.
5. **IP whitelist pour payouts** — bloquant sur Vercel sans proxy à IP fixe.
6. **`settlement.*` payload non garanti** — ne pas construire de logique métier dessus pour l'instant.
7. **`msisdn` vide sur transactions pré 2026-08-17** — seul souci pour les historiques.
8. **Pre-payment OTP** pour Orange Money CI/BF (`otp` dans le body softpay) — différent du post-payment OTP (Coris BJ, Wizall SN) qui passe par `POST /payments/{id}/confirm-otp/`.
9. **Retour return_url uniquement sur succès** — pas sur échec/annulation. Prévoir un timeout polling côté nous.

---

## 10. Env vars à ajouter (quand on implémentera)

```ini
# Live
SASPAY_API_URL=https://api.saspay.me/api/v1
SASPAY_API_KEY=sk_live_xxxxxxxxxxxxxxxxxxxx
SASPAY_WEBHOOK_SECRET=<secret donné 1 fois par le dashboard>

# Sandbox (dev/preview)
SASPAY_API_URL_SANDBOX=https://sandbox-api.saspay.me/api/v1
SASPAY_API_KEY_SANDBOX=sk_test_xxxxxxxxxxxxxxxxxxxx
```

Pas de distinction "charge key" / "payout key" comme Bictorys — **une seule clé** par environnement.

---

## 11. Checklist implementation (à exécuter quand user dira go)

- [ ] `frontend/src/lib/server/payments/saspay.ts` — adapter derrière `PaymentProvider` (modèle : `bictorys.ts`)
- [ ] `frontend/src/app/api/webhooks/saspay/route.ts` — via `createWebhookHandler` existant (raw-body, HMAC `timestamp.body`, tolerance 300s, Serializable tx, outbox)
- [ ] `frontend/src/lib/server/payments/provider-singleton.ts` — router selon `organization.paymentProvider` (déjà enum Prisma)
- [ ] `frontend/src/lib/server/payments/circuit-breaker-redis.ts` — changer `name: 'bictorys.charge'` → `saspay.charge` quand on bascule
- [ ] `frontend/.env.example` + `env.ts` — nouvelles vars SASPAY_*
- [ ] Documentation install dans le README fork — "créer le webhook SasPay dashboard pointant vers /api/webhooks/saspay, copier le secret"
- [ ] Tests : 1 unit sur `saspay.verifyWebhook` (replay + wrong signature + wrong timestamp), 1 integration sur `/api/webhooks/saspay` via `@/test-utils/webhook`
- [ ] Payouts : IP whitelist à documenter — possiblement via un proxy à IP fixe (à chiffrer)
- [ ] Retirer le breaker Bictorys quand le switch est total — OU garder les deux derrière un switch runtime pour une transition progressive

---

## 12. Divers utiles

- **Skill SasPay officielle** : https://docs.saspay.me/ai/skill — un `SKILL.md` prêt à copier dans `.claude/skills/saspay-integration/`. À faire quand on démarre le chantier (pas maintenant — on ne charge pas un skill qu'on n'utilise pas aujourd'hui).
- **Plugin WooCommerce** : https://files.viraclip.me/saspay/docs/saspay-for-woocommerce-1.0.0.zip — intéressant si on fait un fork e-commerce, on peut piquer leurs schémas de payload.
- **Dashboard d'admin** : https://app.saspay.me — c'est là que se gèrent clés, webhooks, IP whitelist, rotations.
