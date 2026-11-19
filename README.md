# 🚀 Syncrolum — Plateforme SaaS Multi-Tenant pour le MLM

> **Conçu et développé par Noko Koné — Vibe Coder & Architecte Logiciel.**

Syncrolum est une infrastructure SaaS B2B de pointe conçue spécifiquement pour l'automatisation, la prospection et la duplication dans l'industrie du marketing de réseau (MLM). Ce n'est pas qu'un simple CRM : c'est un moteur de conversion autonome intégrant des workflows DAG, un checkout hybride (Mobile Money/Stripe), et un Agent IA capable de closer des prospects et de se re-facturer dynamiquement.

---

## 🛠️ Stack Technologique (2026)

L'architecture est "Serverless-First", garantissant une mise à l'échelle instantanée et des coûts d'infrastructure proches de zéro à l'état de veille.

*   **Framework :** Next.js 16.2 (App Router) & React 19
*   **Langage :** TypeScript 5.7 (Mode strict, 100% Type-Safe)
*   **Base de Données :** Neon PostgreSQL (Serverless) via Prisma ORM 5.22
*   **Cache & Edge :** Upstash Redis (Rest API)
*   **Intelligence Artificielle :** Gemini 1.5 Flash (Tool Calling) & `pgvector` (RAG)
*   **Paiements :** Stripe (International) & Bictorys/Paystack (Mobile Money Afrique : Wave, Orange Money, MTN)
*   **Télécoms :** Twilio, Orange SMS, Resend (Pattern Outbox)
*   **Styling :** Tailwind CSS 4 & Lucide Icons

---

## 🏛️ Architecture & Modules Métiers (Les 5 Piliers)

### 1. CRM 360° & Smart Lists (Query Builder AST)
Une vue prospect unifiée sans changement de contexte.
*   **Stockage JSONB :** Les filtres complexes (AND/OR imbriqués à l'infini) sont compilés et sauvegardés en JSON natif.
*   **Query Builder Dynamique :** Traduction de l'AST JSON en requêtes Prisma ultra-performantes, avec isolation mathématique par `organization_id`.
*   **Fiche 360° Triple-Panneau :** Identité & Segmentation (Tags), Timeline Omnicanale (SMS, Email, Système), et Registre Financier (Achats).

### 2. Moteur de Workflows DAG (Graphe Orienté Acyclique)
L'orchestrateur de séquences (Plan 48h, relances).
*   **Algorithme de Kahn :** Détection préventive des cycles infinis.
*   **Machine à États Serverless :** Les nœuds `WAIT` mettent l'exécution en pause (`status: SUSPENDED`) en BDD, réveillés atomiquement par un Cron Job Vercel, économisant 100% du CPU.
*   **Routage Dynamique :** Nœuds `CONDITION` évaluant le cycle de vie du contact en temps réel.

### 3. Système Financier : SaaS Mode & Rebilling
Le moteur de rentabilité invisible de Syncrolum.
*   **Portefeuilles Virtuels (Wallets) :** Chaque sous-compte possède un solde prépayé (`balance_cents`).
*   **Mécanisme Pre-Flight / Post-Flight :** Upstash Redis valide les fonds en <5ms avant chaque action payante (SMS, IA). Neon Postgres grave le Grand Livre (Ledger) avec verrouillage transactionnel (`$transaction`).
*   **Markup IA & Télécom :** Calcul automatique des marges (ex: Tokens OpenRouter facturés x4).

### 4. Agent IA Autonome (Tool Calling & RAG)
Le Closer Virtuel qui travaille 24/7.
*   **RAG Hybride via `pgvector` :** Les PDF tarifaires sont découpés (chunking), vectorisés via `text-embedding-004`, et stockés dans PostgreSQL pour fournir un contexte infaillible à l'agent.
*   **Tool Calling Actif :** L'agent Gemini peut exécuter de vraies mutations en BDD (`book_appointment`, `apply_tag`, `handover_to_human`) basées sur la conversation SMS.
*   **Exécution Asynchrone :** Invocation via `waitUntil()` dans les webhooks pour répondre aux opérateurs télécoms (200 OK) en moins de 3 secondes tout en laissant l'IA réfléchir en arrière-plan.

### 5. Radar Unilevel (Dashboard MLM)
*   Tableau de bord hiérarchique alimenté par requêtes PostgreSQL récursives (CTE) pour visualiser les filleuls.
*   Suivi des KPIs de duplication (Validation du Plan 48h en pourcentage) pour prévenir l'attrition (churn).

---

## ⚙️ Installation & Déploiement Local

### Prérequis
*   Node.js 20+ & `pnpm` 9+
*   Une base de données Neon PostgreSQL (avec `pgvector` activé) hébergée sur [neon.tech](https://neon.tech)
*   Un cluster Upstash Redis

### 1. Clonage et Dépendances
```bash
git clone https://github.com/votre-organisation/syncrolum.git
cd syncrolum
pnpm install
```

### 2. Configuration des Variables d'Environnement
```bash
cp .env.example frontend/.env.local
```
Renseignez les secrets essentiels dans `frontend/.env.local` :
- `DATABASE_URL` & `DIRECT_URL` (copiés depuis [neon.tech](https://neon.tech))
- `JWT_SECRET` (ou `NEXTAUTH_SECRET`, minimum 32 caractères)
- `CRON_SECRET` (sécurisant les tâches de drain `/api/cron/*`)
- `GEMINI_API_KEY` (Google AI Studio pour le Closer IA et l'Embedding RAG)
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`

### 3. Application des Migrations et Amorçage
```bash
pnpm db:migrate:deploy
pnpm --filter ./frontend exec tsx scripts/seed-alpha-leaders.ts --dry-run
```

### 4. Lancement et Validation
```bash
pnpm dev
# Accès : http://localhost:3000/fr

# Smoke test d'authentification :
pnpm smoke:auth
```

---

## 🧭 Inventaire des Routes & Architecture API

L'inventaire complet des 40+ routes API (authentification, webhooks SMS/Mobile Money, AI RAG, rebilling et crons) réside sous `frontend/src/app/api/`.

### 📡 Webhooks Entrants de Production
Pour connecter vos passerelles live en production, configurez ces endpoints :
- **Paiements Stripe Live** : `https://app.syncrolum.com/api/webhooks/stripe`
- **Paiements Mobile Money Bictorys (Wave / OM / MTN)** : `https://app.syncrolum.com/api/webhooks/bictorys`
- **SMS & Télécoms Entrants (Twilio / Orange SMS)** : `https://app.syncrolum.com/api/webhooks/sms`

---

*Syncrolum — Conçu et développé avec passion et rigueur d'ingénierie par **Noko Koné**, Vibe Coder & Architecte Logiciel.*

