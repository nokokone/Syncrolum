# Paiements — Stripe (international) + Mobile Money

Syncrolum facture en **dollars américains (USD)** par défaut. Pour accepter des paiements, vous devez configurer un prestataire. Deux options complémentaires selon votre marché.

> **⚠️ État actuel** : les slots sont prêts côté backend, mais **aucun prestataire n'est activé par défaut**. Ce document explique comment les activer.

---

## Option A — Stripe (recommandé pour international)

Stripe accepte les cartes bancaires du monde entier, gère les abonnements (SaaS), les factures, le portail client (upgrade, cancel, update payment method).

### 1. Créer un compte Stripe

- https://stripe.com → **Start now**
- Activez le mode **Test** d'abord. Vous aurez des clés `pk_test_*` et `sk_test_*`.
- Créez vos produits et prix dans **Products** :
  - `Syncrolum Starter` → prix mensuel $19 (price ID `price_xxx`) + prix annuel $190
  - `Syncrolum Growth` → $49 / $490
  - `Syncrolum Agency` → $149 / $1490

### 2. Configurer le webhook

- **Developers → Webhooks → Add endpoint** :
  - URL : `https://syncrolum.com/api/webhooks/stripe` (à créer, voir plus bas)
  - Events : `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`
- Récupérez le `Signing secret` (`whsec_*`) → `STRIPE_WEBHOOK_SECRET`.

### 3. Variables d'environnement

```
STRIPE_SECRET_KEY="sk_test_..."           # Puis sk_live_ en prod
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

STRIPE_PRICE_STARTER_MONTHLY="price_..."
STRIPE_PRICE_STARTER_YEARLY="price_..."
STRIPE_PRICE_GROWTH_MONTHLY="price_..."
STRIPE_PRICE_GROWTH_YEARLY="price_..."
STRIPE_PRICE_AGENCY_MONTHLY="price_..."
STRIPE_PRICE_AGENCY_YEARLY="price_..."
```

### 4. Implémentation côté code (à créer)

Routes à ajouter (slot pré-réservé mais pas écrit) :

| Route | Rôle |
|---|---|
| `POST /api/billing/checkout` | Crée une session Stripe Checkout, redirige l'utilisateur |
| `POST /api/billing/portal` | Ouvre le Customer Portal Stripe |
| `POST /api/webhooks/stripe` | Reçoit les events webhook, met à jour `Organization.billingStatus` et `.plan` |

Pour l'implémentation, suivez la doc Stripe officielle :
- Checkout : https://stripe.com/docs/payments/accept-a-payment?platform=web&ui=checkout
- Portal : https://stripe.com/docs/billing/subscriptions/integrating-customer-portal
- Webhooks : https://stripe.com/docs/webhooks

**Pattern à respecter** (déjà en place pour Bictorys) :
- Vérifier la signature raw-body AVANT parse.
- Logger dans `WebhookLog` avec `provider="stripe"`.
- Mettre à jour la DB dans une transaction qui écrit aussi dans l'outbox.

### 5. Tester en mode test

Utilisez les cartes de test Stripe (https://stripe.com/docs/testing) :

- `4242 4242 4242 4242` — succès
- `4000 0000 0000 9995` — refusée (fonds insuffisants)
- CVC/exp : n'importe quoi de valide

---

## Option B — Bictorys (Mobile Money Afrique)

Bictorys agrège les Mobile Money ouest-africains : **Wave, Orange Money, Free Money, MTN**. Devises XOF, XAF.

### Déjà pré-câblé

Les routes et le webhook Bictorys sont **présents dans le starter** :

- `POST /api/orders` crée une Order PENDING + redirige vers l'URL de paiement Bictorys.
- `POST /api/webhooks/bictorys` reçoit la notification de paiement, passe l'Order en PAID.
- `POST /api/withdrawals` gère les retraits (payouts).

### 1. Créer un compte Bictorys

Contact : https://bictorys.com/. Il faut un KYC entreprise.

### 2. Variables

```
BICTORYS_API_KEY="..."
BICTORYS_WEBHOOK_SECRET="..."
BICTORYS_API_URL="https://api.bictorys.com"
```

### 3. Mapper le plan Syncrolum au prix Bictorys

Il n'y a pas d'abonnement récurrent natif chez Bictorys. Deux approches :

- **Pay-as-you-go par mois** : l'utilisateur paie 1 mois à l'avance, un cron relance le paiement 2 jours avant expiration.
- **Prépaiement annuel** : paiement unique XOF (prix * 500 pour XOF ≈ USD).

Documentez le prix affiché en **USD équivalent XOF** (ex. $19/mois ≈ 11 500 XOF au taux affiché le jour J).

---

## Important : respect de l'essai gratuit

**Pendant les 14 jours d'essai, aucun prélèvement ne doit avoir lieu.** La route `/api/syncrolum/onboarding` crée l'Organisation avec :

- `billingStatus = TRIALING`
- `trialEndsAt = createdAt + 14 jours`

Le webhook Stripe doit ignorer tout `invoice.paid` tant que l'utilisateur n'a pas explicitement souscrit via `/api/billing/checkout`. **Pas de pré-autorisation CB au signup**.

À l'expiration de l'essai :
- Un cron (`/api/cron/trial-expiry`) à ajouter envoie un email de rappel.
- Si pas d'upgrade, `billingStatus` passe à `CANCELLED` et l'accès à `/app/*` est bloqué (ajouter un garde dans `app/layout.tsx`).

---

## Distinguer prix d'abonnement vs coûts variables

**Dans les offres affichées sur /pricing** :

- Le **prix mensuel** inclut l'accès à la plateforme.
- Les **SMS, WhatsApp, emails en masse, IA** entraînent des **coûts variables** facturés par les prestataires externes (Twilio, Resend, OpenAI…). Ne jamais annoncer "illimité" si le prestataire sous-jacent facture à l'usage.

Ceci est déjà précisé dans `frontend/messages/fr.json` sous `pricing.notes.items`.

---

## Checklist avant mise en production des paiements

- [ ] Compte Stripe en mode Live
- [ ] Webhook endpoint configuré + signing secret
- [ ] Variables Vercel renseignées (production)
- [ ] Routes `/api/billing/*` implémentées
- [ ] Table `Organization` mise à jour par le webhook (plan + billingStatus)
- [ ] Gate `billingStatus === 'CANCELLED'` bloque l'accès au dashboard
- [ ] Email de rappel J-3 avant fin d'essai
- [ ] CGU mentionnent clairement les prix, conditions d'annulation, remboursement
- [ ] Compliance : TVA (France : 20 %, UE : OSS), facture avec mentions légales
