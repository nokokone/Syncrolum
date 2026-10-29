# Services externes

Liste exhaustive des services tiers que Syncrolum peut utiliser, leur rôle, leur caractère obligatoire/optionnel, et les variables d'environnement associées.

**Principe** : chaque service est *env-gated*. L'application démarre et fonctionne même sans eux configurés — les features correspondantes affichent "Non disponible" ou renvoient 404 silencieusement.

---

## 🟢 Obligatoires

### Neon (PostgreSQL)

- **Rôle** : base de données principale.
- **Coût** : gratuit jusqu'à 0,5 Go et 1 branche. Payant au-delà.
- **Variables** :
  - `DATABASE_URL` (connection pooler)
  - `DIRECT_URL` (sans pooler, pour migrations)
- **Documentation** : https://neon.tech/docs
- **Test** : `curl https://syncrolum.com/api/readyz` → `{ "ok": true, "db": "ok" }`

---

## 🟡 Fortement recommandés (fonctionnent mais limités sans)

### Resend (emails transactionnels)

- **Rôle** : envoi des emails de vérification de compte, reset de mot de passe, notifications, lead contact.
- **Coût** : 100 emails/jour gratuit, puis à partir de $20/mois.
- **Variables** :
  - `RESEND_API_KEY`
  - `EMAIL_FROM` (ex. `"Syncrolum <noreply@syncrolum.com>"`, le domaine doit être vérifié dans Resend)
  - `CONTACT_RECIPIENT` (destinataire des leads du formulaire /contact)
- **Documentation** : https://resend.com/docs
- **Alternative** : Postmark, SendGrid, Mailgun — adapter le driver dans `frontend/src/lib/server/email.ts`.
- **⚠️ Sans Resend** : les emails de vérification ne partent pas. L'utilisateur doit être validé manuellement (requête SQL `UPDATE "User" SET "emailVerifiedAt" = NOW()`).

### Upstash Redis

- **Rôle** : rate-limiting (login, signup, forgot-password), leader election pour les crons, outbox dispatch.
- **Coût** : gratuit jusqu'à 10 000 commandes/jour.
- **Variables** :
  - `UPSTASH_REDIS_REST_URL`
  - `UPSTASH_REDIS_REST_TOKEN`
- **Documentation** : https://upstash.com/docs/redis
- **⚠️ Sans Upstash** : le rate-limit retombe sur un store in-memory (par instance Vercel) — correct en dev, insuffisant en prod (brute-force possible).

---

## 🔵 Optionnels (ajoutent des fonctionnalités)

### Stripe (paiements international)

- **Rôle** : abonnements SaaS, cartes bancaires internationales, portail client.
- **Coût** : 1,4 % + 0,25 € par transaction en Europe. Pas d'abo fixe.
- **Variables à ajouter** :
  - `STRIPE_SECRET_KEY`
  - `STRIPE_PUBLISHABLE_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `STRIPE_PRICE_STARTER_MONTHLY`, `STRIPE_PRICE_STARTER_YEARLY`, etc.
- **Documentation** : https://stripe.com/docs
- **Implémentation** : voir `docs/PAIEMENTS.md`. Un slot est prévu dans `frontend/src/lib/server/payments/`, à activer.

### Bictorys (Mobile Money, Afrique de l'Ouest)

- **Rôle** : paiements Wave, Orange Money, Free Money, MTN. XOF, XAF.
- **Coût** : variable selon pays et volumes. Contact : https://bictorys.com/
- **Variables** :
  - `BICTORYS_API_KEY`
  - `BICTORYS_WEBHOOK_SECRET`
- **Pré-câblé** : routes `/api/orders` et `/api/webhooks/bictorys` déjà présentes.

### Google OAuth (Sign in with Google)

- **Rôle** : connexion rapide via compte Google.
- **Coût** : gratuit.
- **Variables** :
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - URL de callback à ajouter dans Google Cloud Console : `https://syncrolum.com/api/auth/oauth/google/callback`
- **Documentation** : https://developers.google.com/identity/protocols/oauth2
- **Implémentation** : via la lib `arctic`, routes dans `frontend/src/app/api/auth/oauth/`.

### Cloudinary (stockage fichiers / médias)

- **Rôle** : avatars utilisateurs, pièces jointes contacts, images formulaires.
- **Coût** : gratuit jusqu'à 25 crédits/mois.
- **Variables** :
  - `CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`
- **Alternative** : Vercel Blob, AWS S3 — adapter `frontend/src/lib/server/upload/`.

### Sentry (monitoring erreurs)

- **Rôle** : capture des erreurs serveur et client, traces de performance.
- **Coût** : gratuit jusqu'à 5 000 events/mois.
- **Variables** :
  - `SENTRY_DSN`
  - `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` (optionnels, pour l'upload de sourcemaps en CI)
- **Documentation** : https://docs.sentry.io/platforms/javascript/guides/nextjs/

### Vercel OTEL (traces distribuées)

- Activé automatiquement sur Vercel si `@vercel/otel` est installé (déjà inclus).
- Pas de variable à configurer.

---

## 🟣 SMS / WhatsApp (non implémentés, slot prévu)

Pas de provider par défaut. Options recommandées pour l'Afrique + international :

- **Twilio** (international) — https://www.twilio.com/
- **Vonage** (international) — https://www.vonage.com/
- **Africa's Talking** (Afrique) — https://africastalking.com/
- **WaSender** (WhatsApp Business, Afrique) — https://wasender.co/

**À chaque message envoyé = coût variable facturé par le prestataire.** Ne jamais annoncer "SMS illimité" dans une offre.

Variables à prévoir (exemple Twilio) :
```
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
```

Et un driver à écrire dans `frontend/src/lib/server/messaging/sms.ts`.

---

## Récapitulatif : combien ça coûte minimum ?

**Démarrage (0 utilisateur payant)** :
- Neon : $0
- Vercel : $0 (Hobby) ou $20/mois (Pro, recommandé pour prod)
- Resend : $0 (jusqu'à 100 emails/j)
- Upstash : $0
- **Total : $0 à $20/mois** avant premier revenu.

**En croissance (100 utilisateurs payants, 10 000 contacts)** :
- Vercel Pro : $20
- Neon Pro : $19
- Resend : $20
- Upstash : $0 (dans les quotas)
- Stripe : 1,4 % du CA
- **Total : ~$60/mois fixes + 1,4 % du CA.**

---

## Comment je sais qu'un service est bien connecté ?

À chaque service, un endpoint ou un comportement vérifiable :

- Neon : `/api/readyz` → `{ db: "ok" }`
- Resend : essayez `/forgot-password`, l'email doit arriver (sinon : logs Vercel).
- Stripe : `/api/orders` POST avec mode test, Stripe dashboard voit la transaction.
- Google OAuth : `/api/auth/oauth/google/start` doit rediriger vers Google.
- Sentry : déclencher une erreur en dev → `/api/health?boom=1` (à ajouter) → voir dans Sentry.
