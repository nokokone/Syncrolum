# Guide débutant — modifier Syncrolum sans tout casser

Ce guide s'adresse à une personne qui n'a jamais fait de dev web. Il explique **étape par étape** comment faire les modifications courantes sans compétences techniques avancées.

> 💡 **Règle d'or** : avant toute modification, **sauvegardez** le projet. Un simple `git commit` ou une copie du dossier suffit.

---

## 1. Modifier les textes affichés (toutes langues)

Tous les textes du site vivent dans deux fichiers :

```
frontend/messages/fr.json      ← Français
frontend/messages/en.json      ← Anglais
```

Chaque entrée est au format :

```json
{
  "home": {
    "hero": {
      "title": "La plateforme tout-en-un pour faire grandir votre entreprise"
    }
  }
}
```

**Pour changer un texte** : ouvrez le fichier dans un éditeur (VSCode, Notepad++, Sublime), modifiez le texte entre guillemets, enregistrez. **Les clés (`title`, `hero`…) ne doivent PAS changer**, seulement les valeurs.

⚠️ **Toujours modifier les deux fichiers** (FR + EN). Si vous ne traduisez pas une entrée, mettez une version provisoire mais ne la supprimez pas : l'app crashera.

Après modification : redémarrez le serveur de dev (`Ctrl+C` puis `pnpm dev`) ou redéployez sur Vercel.

---

## 2. Modifier les prix

Les prix sont centralisés à **un seul endroit** :

```
frontend/src/app/[locale]/(public)/pricing/PricingClient.tsx
```

Au début du fichier :

```typescript
const PLANS = [
  { id: 'starter', monthly: 19, annual: 190, highlighted: false },
  { id: 'growth', monthly: 49, annual: 490, highlighted: true },
  { id: 'agency', monthly: 149, annual: 1490, highlighted: false },
  { id: 'enterprise', monthly: null, annual: null, highlighted: false },
] as const;
```

- `monthly` : prix mensuel en USD.
- `annual` : prix total pour un an (facturé en une fois).
- `highlighted: true` met le plan en avant.
- `monthly: null` → le plan s'affiche "Nous contacter".

Les descriptions et les features sont dans `frontend/messages/fr.json` et `en.json` sous `pricing.plans.<id>.features`.

---

## 3. Modifier le logo et les couleurs

### Logo

Remplacez le fichier :

```
frontend/public/images/logo-syncrolum.webp
```

Par votre nouveau logo (même nom), au format WebP de préférence (plus léger). Gardez une taille raisonnable (max 800×200px, 50 KB).

### Couleurs

Les couleurs principales sont dans :

```
frontend/src/app/globals.css
```

En haut du fichier :

```css
@theme {
  --color-brand-500: #06b6d4;  /* Couleur principale */
  --color-brand-700: #0e7490;  /* Variante foncée */
  /* ... */
}
```

Modifiez `#06b6d4` par votre couleur de marque. Pour trouver un code couleur : https://coolors.co/

Pensez à garder un **contraste suffisant** avec le blanc (sinon le texte sur bouton ne sera plus lisible).

---

## 4. Modifier le nom de l'entreprise ou les coordonnées

- **Nom de l'entreprise** : dans `frontend/messages/fr.json` et `en.json`, cherchez "Syncrolum" et remplacez (il n'y a pas d'endroit central car c'est aussi le nom de la marque).
- **Email de contact** : dans `fr.json` / `en.json` sous `contact.info.emailValue` et `contact.info.supportValue`.
- **Logo + favicon** : `frontend/public/images/`.
- **Titre d'onglet** : `meta.title` dans `fr.json` / `en.json`.

---

## 5. Ajouter une nouvelle page publique

Supposons que vous vouliez ajouter une page `/blog`.

1. Créez le fichier :
   ```
   frontend/src/app/[locale]/(public)/blog/page.tsx
   ```

2. Contenu minimal :
   ```tsx
   import { setRequestLocale } from 'next-intl/server';

   export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
     const { locale } = await params;
     setRequestLocale(locale);
     return (
       <div className="mx-auto max-w-4xl px-6 py-16">
         <h1 className="text-3xl font-bold">Blog</h1>
         <p className="mt-4 text-ink-600">Bientôt disponible.</p>
       </div>
     );
   }
   ```

3. (Optionnel) Ajoutez un lien dans le menu : éditez `frontend/src/components/landing/Header.tsx`.

La page est accessible à `/fr/blog` et `/en/blog`.

---

## 6. Travailler sans casser la version en ligne

**Toujours** modifier dans une **branche Git** séparée :

```bash
git checkout -b modif-tarifs       # Nouvelle branche
# ... faire les modifications ...
git add .
git commit -m "Ajusté les prix"
git push -u origin modif-tarifs
```

Vercel déploiera automatiquement cette branche en **Preview** (URL unique, type `syncrolum-abc123.vercel.app`). Vous pouvez tester **sans impacter la version live**.

Quand vous êtes sûr :

```bash
git checkout main
git merge modif-tarifs
git push
```

Vercel déploie en production.

---

## 7. Sauvegarder les fichiers et la base de données

### Fichiers du code

Git gère ça pour vous : chaque `git commit` est une sauvegarde. Pour sauvegarder sur votre machine :

```bash
cd ..
cp -r Syncrolum Syncrolum-backup-2026-10-29
```

### Base de données Neon

Neon fait des **branches** automatiques pour vous (plan Free limité à 1 branche). Pour une vraie sauvegarde :

```bash
# Depuis votre machine, avec DIRECT_URL dans l'env :
pg_dump "$DIRECT_URL" > backup-$(date +%Y-%m-%d).sql
```

Pour restaurer :

```bash
psql "$DIRECT_URL" < backup-2026-10-29.sql
```

**Avant toute migration risquée**, faites un dump.

---

## 8. Appliquer une migration de base de données

Si vous modifiez `frontend/prisma/schema.prisma` (ajouter une colonne, par exemple) :

```bash
cd frontend
pnpm db:migrate:dev --name ma-modification
```

Prisma génère une migration SQL dans `prisma/migrations/<timestamp>_ma-modification/`. Elle sera appliquée automatiquement en prod au prochain `pnpm db:migrate:deploy`.

**Jamais** supprimer un dossier de migration existant ou modifier son `migration.sql` après qu'il a été appliqué.

---

## 9. Prévisualiser et vérifier une mise à jour

### En local

```bash
cd frontend
pnpm dev
# Ouvrez http://localhost:3000
```

### Sur Vercel Preview

Chaque `git push` sur une branche non-`main` déclenche un déploiement Preview. L'URL s'affiche dans Vercel ou dans votre PR GitHub.

**Vérifiez systématiquement** :
- Les pages chargent sans erreur.
- Le changement visible correspond à ce que vous vouliez.
- Les deux langues (FR + EN) fonctionnent.
- Mobile + desktop s'affichent correctement (ouvrir les devtools F12 → mode responsive).

---

## 10. Publier sur Vercel

Trois façons :

1. **Push git automatique** : chaque `git push` sur `main` déclenche un déploiement production.
2. **Vercel CLI** : `vercel --prod` depuis le dossier `frontend/`.
3. **Dashboard Vercel** : Deployments → `Redeploy`.

---

## 11. Revenir à la version précédente

Deux manières de rollback :

### Côté Vercel (recommandé, instantané)

1. Vercel → **Deployments**.
2. Trouver le dernier déploiement vert.
3. `⋯` → **Promote to Production**.

Pas de rebuild, pas de risque.

### Côté Git

```bash
git revert HEAD      # Crée un commit qui défait le dernier
git push
```

Vercel redéploie automatiquement.

---

## 12. Variables d'environnement et services connectés

Les variables (`DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`, …) ne sont **jamais dans le code**. Elles sont :

- En local : dans `frontend/.env.local` (ignoré par git).
- En prod : dans Vercel → Settings → Environment Variables.

**Pour ajouter un nouveau service** (ex. Twilio pour les SMS) :

1. Créez le compte Twilio, obtenez les clés.
2. Dans Vercel : **Settings → Environment Variables**, ajouter `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, etc.
3. Dans votre code, lisez `process.env.TWILIO_ACCOUNT_SID`.
4. Redéployez.

**Pour retirer un service** : supprimez les variables dans Vercel + redéployez. L'app continuera de marcher si vous avez bien gated les appels avec `if (!process.env.XXX) return`.

---

## 13. En cas de doute

- **Ne supprimez jamais** un fichier dont vous ignorez le rôle.
- **Avant une grosse modif** : `git commit` + branche.
- **En cas de bug** : rollback Vercel, puis investigation à froid.
- **Les logs Vercel** (Deployments → Function Logs) montrent les erreurs serveur.
- **La console navigateur** (F12 → Console) montre les erreurs côté client.

---

## Ressources utiles

- Documentation Next.js : https://nextjs.org/docs
- Documentation Prisma : https://www.prisma.io/docs
- Documentation Neon : https://neon.tech/docs
- Documentation Vercel : https://vercel.com/docs
- Documentation Tailwind : https://tailwindcss.com/docs
