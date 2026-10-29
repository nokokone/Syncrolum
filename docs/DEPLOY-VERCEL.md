# Déploiement sur Vercel

Guide pas à pas pour mettre Syncrolum en ligne sur Vercel avec Neon comme base de données.

**Prérequis** : un compte Vercel (le plan Pro est optimal pour un SaaS en production, mais le plan Hobby suffit pour tester), un repo GitHub, un projet Neon.

---

## 1. Préparer le repo

Avant tout push, assurez-vous que :

- `.env.local` **n'est jamais commité** (il est déjà dans `.gitignore`).
- Vous avez signé un commit propre avec le projet complet.

```bash
cd "D:/SaaS Sauvegarde/Syncrolum"
git init
git add .
git commit -m "Initial Syncrolum commit"
# Créer un repo privé sur GitHub (via l'UI ou gh CLI)
git remote add origin git@github.com:<votre-user>/syncrolum.git
git push -u origin main
```

---

## 2. Créer le projet Vercel

1. Allez sur https://vercel.com → **Add New** → **Project**.
2. Importez le repo `syncrolum`.
3. **Root Directory** : cliquez sur **Edit** et choisissez `frontend/`.
   - C'est crucial : la racine du monorepo contient `package.json` et `pnpm-workspace.yaml`, mais le code Next.js est dans `frontend/`.
4. **Framework Preset** : Next.js (détecté automatiquement).
5. **Build Command** : laisser par défaut (`next build`).
6. **Install Command** : `pnpm install` (ou laisser automatique si pnpm est détecté).
7. **Output Directory** : laisser par défaut.

Ne cliquez pas encore sur **Deploy**.

---

## 3. Ajouter les variables d'environnement

Dans **Settings → Environment Variables**, ajoutez (pour l'environnement **Production** au minimum, idéalement aussi **Preview**) :

### Variables requises

| Nom | Valeur |
|---|---|
| `DATABASE_URL` | URL Neon pooler, ex. `postgresql://user:pass@ep-xxx-pooler.aws.neon.tech/syncrolum?pgbouncer=true&connection_limit=1&pool_timeout=15&sslmode=require` |
| `DIRECT_URL` | URL Neon sans pooler, pour les migrations |
| `JWT_SECRET` | Généré avec `openssl rand -base64 48` |
| `ENCRYPTION_KEY` | Généré avec `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `CRON_SECRET` | Généré avec `openssl rand -base64 32` |
| `APP_URL` | `https://syncrolum.com` (ou l'URL Vercel temporaire si le domaine n'est pas encore relié) |
| `COOKIE_PREFIX` | `syncrolum` |
| `NEXT_PUBLIC_COOKIE_PREFIX` | `syncrolum` |
| `AUTH_PROTECTED_PREFIXES` | `/app` |
| `AUTH_LOGIN_PATH` | `/login` |

### Variables optionnelles (ajouter quand les services sont configurés)

- `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_RECIPIENT` — pour les emails
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — pour rate-limit
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — pour Sign in with Google
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — stockage média
- `SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` — monitoring
- `BICTORYS_API_KEY`, `BICTORYS_WEBHOOK_SECRET` — paiements Mobile Money

---

## 4. Appliquer les migrations Prisma

Deux options :

### Option A — Depuis votre machine locale (recommandé pour la 1re fois)

```bash
cd frontend
# Avec les URLs Neon dans .env.local :
pnpm db:migrate:deploy
```

### Option B — Via un Vercel Build Hook ou un GitHub Action

Pour automatiser à chaque push :

```yaml
# .github/workflows/migrate.yml
name: Prisma migrate on deploy
on:
  push:
    branches: [main]
jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter frontend run db:migrate:deploy
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          DIRECT_URL: ${{ secrets.DIRECT_URL }}
```

---

## 5. Déployer

De retour sur Vercel : cliquez sur **Deploy**. Comptez 3-6 min pour le premier build.

Le build échouera si :
- Une variable requise manque (`JWT_SECRET` par exemple).
- Les migrations n'ont pas été appliquées (certaines routes vont planter au premier appel).
- Le `Root Directory` n'est pas `frontend/`.

---

## 6. Vérifier le déploiement

Une fois le déploiement vert :

1. Ouvrir l'URL Vercel (ou syncrolum.com si DNS déjà configuré).
2. Vérifier `/api/health` → doit renvoyer `{ "ok": true, ...}`.
3. Vérifier `/api/readyz` → doit renvoyer `{ "ok": true, "db": "ok" }`.
4. Créer un compte via `/fr/signup`.
5. Vérifier l'email (via boîte mail si Resend configuré, sinon via `SELECT * FROM "VerificationCode"` dans Neon).

---

## 7. Promouvoir un bootstrap SUPERADMIN

Les comptes d'administration (`/admin`) nécessitent le rôle `SUPERADMIN`. À exécuter depuis votre machine locale **une seule fois** après le premier signup :

```bash
cd frontend
pnpm db:make-superadmin votre-email@exemple.com
```

Vous aurez alors accès à `/api/admin/*` et aux outils back-office.

---

## 8. Rollback

Vercel garde tous les déploiements précédents. Pour revenir à une version :

1. **Deployments** → trouver la version qui marchait.
2. Cliquer sur `⋯` → **Promote to Production**.

Pour les migrations Prisma : il n'y a pas de rollback automatique. Il faut écrire manuellement un `migration.sql` qui défait les changements.

---

## 9. Build hooks et branches

- **Production** : branch `main` → URL `syncrolum.com`.
- **Preview** : toutes les autres branches → URL unique par commit, idéal pour review PR.
- Les **variables d'environnement** peuvent être scopées par environnement (Production / Preview / Development).

---

## Limites connues

- **Edge functions** : les routes d'auth sont `runtime=nodejs` (le middleware Edge accède au cookie mais ne vérifie pas le JWT). Ne pas changer sans comprendre le flow refresh-and-return.
- **Timeout** : les fonctions Vercel ont un timeout par défaut (voir `vercel.json`). Les crons longs doivent être découpés via l'outbox pattern déjà en place.
- **Concurrence Neon** : `connection_limit=1` est obligatoire sur le pooler, sous peine d'épuiser la limite Neon à concurrence modérée.
