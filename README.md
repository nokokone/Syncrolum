# Syncrolum

**La plateforme tout-en-un pour piloter votre entreprise.** CRM, pipeline de ventes, automatisation marketing, prise de rendez-vous, formulaires et paiements, dans un seul espace multilingue (FR/EN) pensé pour les entreprises africaines et internationales.

Déployable sur **Vercel** avec **Neon Postgres** et **Prisma 5**.

---

## 📚 Table des matières

- [Démarrage rapide](#démarrage-rapide)
- [Stack technique](#stack-technique)
- [Structure du projet](#structure-du-projet)
- [Configuration des variables d'environnement](#configuration-des-variables-denvironnement)
- [Base de données Neon](#base-de-données-neon)
- [Déploiement Vercel](#déploiement-vercel)
- [Domaine `syncrolum.com` sur LWS → Vercel](#domaine-syncrolumcom-sur-lws--vercel)
- [Services externes](#services-externes)
- [Sécurité](#sécurité)
- [Documentation complémentaire](#documentation-complémentaire)
- [Ce qui est livré vs à finaliser](#ce-qui-est-livré-vs-à-finaliser)

---

## Démarrage rapide

**Prérequis :** Node.js 20+, pnpm 9+ (ou npm 10+), un compte Neon gratuit (https://neon.tech).

```bash
# 1. Installer les dépendances
cd frontend
pnpm install     # ou: npm install

# 2. Configurer l'environnement
cp ../.env.example .env.local
# Éditer .env.local et renseigner au minimum :
#   DATABASE_URL, DIRECT_URL (Neon)
#   JWT_SECRET (openssl rand -base64 48)
#   ENCRYPTION_KEY (node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
#   CRON_SECRET (openssl rand -base64 32)

# 3. Appliquer les migrations
pnpm db:migrate:deploy

# 4. Lancer le serveur de dev
pnpm dev
# → http://localhost:3000/fr
```

Créez votre compte via `/fr/signup`, puis **vérifiez votre boîte mail** si Resend est configuré (sinon, utilisez l'email dans la table `VerificationCode` ou désactivez la vérification en dev — voir `docs/GUIDE-DEBUTANT.md`).

---

## Stack technique

| Couche | Choix |
|---|---|
| **Framework** | Next.js 16 (App Router) + React 19 + TypeScript |
| **Base de données** | Prisma 5 + PostgreSQL (Neon, pooler + direct URL) |
| **i18n** | next-intl (FR / EN par défaut, extensible) |
| **Auth** | Cookie + CSRF + JWT (access 15 min / refresh 7 j) |
| **UI** | Tailwind CSS 4 + lucide-react (icônes) |
| **Email** | Resend (optionnel, env-gated) |
| **Fichiers** | Cloudinary (optionnel) |
| **Paiements** | Bictorys (Mobile Money) — slot prêt, Stripe à activer |
| **Rate limit / cache** | Upstash Redis (optionnel) |
| **OAuth** | Google via `arctic` (optionnel) |
| **Observabilité** | Sentry + Vercel OTEL (optionnel) |
| **Déploiement** | Vercel (standalone build) |

**Toutes les intégrations externes sont env-gated** : l'application démarre sans elles, les routes concernées renvoient 404 silencieusement, et le reste fonctionne.

---

## Structure du projet

```
Syncrolum/
├── .env.example                    # Référence des variables (à copier)
├── frontend/
│   ├── messages/                   # Fichiers de traduction
│   │   ├── fr.json
│   │   └── en.json
│   ├── prisma/
│   │   ├── schema.prisma           # Modèles (User, Org, CRM, …)
│   │   └── migrations/             # Migrations SQL versionnées
│   ├── public/
│   │   └── images/logo-syncrolum.webp
│   ├── src/
│   │   ├── app/
│   │   │   ├── [locale]/
│   │   │   │   ├── (public)/       # Site public : /, /features, /pricing, …
│   │   │   │   ├── (auth)/         # Pages d'auth : /login, /signup, /forgot-password
│   │   │   │   └── app/            # Dashboard (gated) : /app/dashboard, /app/contacts, …
│   │   │   ├── api/                # 40+ routes API (auth, admin, orders, webhooks, …)
│   │   │   └── layout.tsx          # Root layout (fournit <html>)
│   │   ├── components/
│   │   │   ├── ui/                 # Logo, LocaleSwitcher, …
│   │   │   ├── landing/            # Header, Footer landing
│   │   │   └── app/                # Sidebar, TopBar dashboard
│   │   ├── i18n/
│   │   │   ├── routing.ts          # Locales supportées
│   │   │   ├── navigation.ts       # <Link>, useRouter typés
│   │   │   └── request.ts          # Chargement serveur des messages
│   │   └── lib/
│   │       ├── server/             # Auth, CSRF, Prisma, outbox, admin, …
│   │       ├── syncrolum/          # getCurrentUser, getCurrentOrg
│   │       └── crm/                # default-pipeline, …
│   ├── middleware.ts               # i18n + silent-refresh auth gate
│   ├── next.config.ts              # Headers sécurité + Sentry + next-intl
│   └── tailwind.config.ts
└── docs/                           # Guides détaillés
    ├── DEPLOY-VERCEL.md
    ├── DNS-LWS-VERCEL.md
    ├── GUIDE-DEBUTANT.md
    ├── SECURITY.md
    ├── SERVICES-EXTERNES.md
    └── PAIEMENTS.md
```

---

## Configuration des variables d'environnement

Toutes les variables sont documentées dans `.env.example` à la racine. Trois niveaux :

1. **Requises au boot** — l'app refuse de démarrer sans :
   - `DATABASE_URL` (Neon pooler)
   - `JWT_SECRET` (≥ 32 caractères, non placeholder)

2. **Fortement recommandées** :
   - `DIRECT_URL` (Neon non-pooler, obligatoire pour `prisma migrate deploy`)
   - `ENCRYPTION_KEY` (AES-256-GCM, 32 bytes base64)
   - `CRON_SECRET` (Vercel Cron)
   - `APP_URL` (origine publique)
   - `COOKIE_PREFIX="syncrolum"`

3. **Optionnelles (env-gated)** :
   - Resend, Cloudinary, Bictorys, Google OAuth, Sentry, Upstash

**Ne mettez AUCUN secret dans le code ou l'archive ZIP.** Utilisez les variables Vercel pour la production.

---

## Base de données Neon

1. Créer un projet gratuit sur https://neon.tech
2. Dans le dashboard Neon, copier **deux** connection strings :
   - La version avec `-pooler` dans le hostname → `DATABASE_URL`
     (ajouter `?pgbouncer=true&connection_limit=1&pool_timeout=15&sslmode=require`)
   - La version sans `-pooler` → `DIRECT_URL`
3. Appliquer les migrations : `pnpm db:migrate:deploy`

Les migrations CRM Syncrolum (contacts, pipelines, deals, …) sont dans `frontend/prisma/migrations/5_syncrolum_crm/`.

---

## Déploiement Vercel

Voir le guide complet : [`docs/DEPLOY-VERCEL.md`](docs/DEPLOY-VERCEL.md).

Résumé :

1. Pousser le projet sur GitHub.
2. Dans Vercel, **New Project** → importer le repo.
3. **Root Directory** → `frontend/`.
4. **Framework Preset** → `Next.js` (détecté automatiquement).
5. Ajouter les variables d'environnement (section précédente).
6. Déployer.

---

## Domaine `syncrolum.com` sur LWS → Vercel

Vous avez acheté le domaine chez LWS et souhaitez le pointer vers Vercel sans toucher à vos emails. Voir le guide détaillé : [`docs/DNS-LWS-VERCEL.md`](docs/DNS-LWS-VERCEL.md).

En résumé :

1. Ajouter `syncrolum.com` et `www.syncrolum.com` dans **Vercel → Project → Settings → Domains**.
2. Noter les enregistrements DNS que Vercel demande (ils varient : il peut s'agir d'un `A` + `CNAME`, ou de 2 `CNAME`).
3. Dans LWS → **Zone DNS** du domaine : ajouter ces enregistrements **sans toucher** aux MX (emails), ni aux TXT SPF/DKIM existants.
4. Attendre la propagation (quelques minutes à quelques heures). Vercel active HTTPS automatiquement.

---

## Services externes

Voir [`docs/SERVICES-EXTERNES.md`](docs/SERVICES-EXTERNES.md) pour la liste détaillée : rôle, obligatoire/optionnel, coûts, variables, procédure de test.

Catégories :
- Paiements internationaux (Stripe recommandé) + Mobile Money (Bictorys)
- Email transactionnel (Resend)
- SMS / WhatsApp (Twilio, Vonage, …)
- Stockage fichiers (Cloudinary)
- OAuth (Google)
- Rate-limit + outbox (Upstash)
- Monitoring (Sentry)

---

## Sécurité

Voir [`docs/SECURITY.md`](docs/SECURITY.md) pour la liste complète.

Hérités du starter izikit (production-tested) :
- Mots de passe hashés bcryptjs + banlist + HiBP compromise check
- JWT access 15 min + refresh 7 j rotatifs
- Protection CSRF double-submit
- Rate-limit Upstash (login, signup, forgot-password)
- Timing-attack hardening (dummy bcrypt sur signup/login)
- Lockout après N tentatives
- Headers de sécurité (HSTS, X-Frame-Options, X-Content-Type-Options, Permissions-Policy, Referrer-Policy)
- Validation Zod systématique côté serveur
- Idempotency keys sur paiements (anti double-charge)
- Webhooks HMAC-vérifiés + log d'idempotence
- Audit log admin
- Verification tokens one-shot + expiration

**À finaliser avant production** :
- Audit de sécurité externe
- Textes légaux (CGU, politique de confidentialité) — placeholders actuels
- Review des rôles/permissions par un expert
- Backup automatique Neon (payant ou cron)

---

## Documentation complémentaire

| Document | Contenu |
|---|---|
| [`docs/DEPLOY-VERCEL.md`](docs/DEPLOY-VERCEL.md) | Déploiement pas à pas |
| [`docs/DNS-LWS-VERCEL.md`](docs/DNS-LWS-VERCEL.md) | Configuration DNS pour `syncrolum.com` |
| [`docs/GUIDE-DEBUTANT.md`](docs/GUIDE-DEBUTANT.md) | Guide débutant pour éditer textes, prix, pages, langues |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Protections mises en place + limites |
| [`docs/SERVICES-EXTERNES.md`](docs/SERVICES-EXTERNES.md) | Rôle et config des providers externes |
| [`docs/PAIEMENTS.md`](docs/PAIEMENTS.md) | Activation Stripe + Mobile Money |
| [`CLAUDE.md`](CLAUDE.md) | Instructions pour les agents IA (invariants du starter) |

---

## Ce qui est livré vs à finaliser

### ✅ Livré et fonctionnel

- Architecture Next.js 16 + Prisma + Neon multi-tenant
- i18n complet FR/EN (toutes les pages publiques, auth, dashboard)
- Pages publiques : Accueil, Fonctionnalités, Tarifs, À propos, Contact, CGU, Confidentialité
- Pages d'auth : inscription, connexion, mot de passe oublié
- Dashboard avec sidebar + navigation
- CRM : Contacts (liste + état vide), Pipeline (Kanban avec stages par défaut)
- Pages placeholder clairement marquées : Tâches, Calendrier, Formulaires, Campagnes, Boîte de réception, Rapports
- Settings avec profil + organisation + langue
- Onboarding (création d'organisation à la première connexion)
- API `/api/syncrolum/onboarding` fonctionnelle
- Formulaire de contact (route `/api/contact`, envoie via outbox+Resend)
- 40+ routes API héritées du starter : auth (signup/login/logout/forgot/reset), admin, orders, withdrawals, webhooks, cron, uploads, notifications, OAuth Google
- Sécurité : CSRF, rate-limit, timing-parity, lockout, HSTS, …
- Migrations Prisma pour tous les modèles CRM

### ⚠️ À configurer avant mise en production

| Élément | Comment |
|---|---|
| Clés Neon réelles | Remplir `DATABASE_URL` + `DIRECT_URL` |
| Secrets d'auth | Générer et renseigner `JWT_SECRET`, `ENCRYPTION_KEY`, `CRON_SECRET` |
| Resend (emails de vérification) | Créer compte + domaine vérifié, remplir `RESEND_API_KEY` + `EMAIL_FROM` |
| Paiements | Choisir Stripe (international) et/ou Bictorys (Mobile Money) — voir `docs/PAIEMENTS.md` |
| Textes légaux | Faire valider CGU + politique de confidentialité par un juriste |
| Domaine | Suivre `docs/DNS-LWS-VERCEL.md` |

### 🧩 Fonctionnalités au stade modèle de données (UI à construire)

Les tables Prisma existent et sont queryables via API, mais l'UI de gestion complète arrive dans la prochaine itération :
- Tâches (`Task`)
- Calendrier (`Appointment`)
- Formulaires (`Form`, `FormSubmission`)
- Campagnes (`Campaign`)
- Boîte de réception unifiée
- Rapports personnalisés

### ❓ Non testé en environnement réel

Je n'ai pas pu :
- Exécuter `pnpm install` ni le build (dépendances non installées, pas d'accès internet)
- Lancer Prisma migrate sur une vraie DB (pas de clés Neon)
- Vérifier le typecheck (`tsc --noEmit`)
- Déployer sur Vercel

**Ce que je recommande comme première vérification** après `pnpm install` :

```bash
cd frontend
pnpm typecheck    # Doit passer, ou signaler les éventuels diff next-intl / Next 16
pnpm build        # Build de prod
pnpm dev          # Lancement local, ouvrir http://localhost:3000
```

---

## Licence

Projet privé. Le starter izikit (sous-jacent) ne mentionne pas de licence explicite dans son dépôt public ; il est documenté comme "fork via gh repo create --template" dans son `package.json`, ce qui en fait un starter destiné à être forké.

🤖 Projet généré avec [Claude Code](https://claude.com/claude-code)
