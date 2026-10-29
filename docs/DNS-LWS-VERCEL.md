# Configurer `syncrolum.com` (LWS) pour pointer vers Vercel

Vous avez acheté le domaine `syncrolum.com` chez **LWS**. Le site Syncrolum sera hébergé sur **Vercel**, mais vos éventuels **emails chez LWS doivent continuer à fonctionner**. Ce guide explique comment déléguer uniquement le web à Vercel sans toucher aux emails.

**⚠️ À lire avant de commencer** :

- **Ne changez PAS les serveurs de noms (nameservers)** du domaine chez LWS. Nous ne faisons que modifier la **zone DNS** (= ajouter deux lignes).
- **Ne touchez PAS** aux enregistrements `MX`, `TXT` (SPF, DKIM, DMARC) existants. Ce sont vos emails.
- Les valeurs DNS exactes **sont fournies par Vercel** au moment de l'ajout du domaine. Elles peuvent varier (un `A` + un `CNAME`, ou deux `CNAME` selon la configuration moderne). **Reprenez toujours les valeurs affichées par Vercel**, pas celles d'un tutoriel ancien.

---

## Étape 1 — Ajouter le domaine dans Vercel

1. Ouvrez votre projet Syncrolum sur Vercel.
2. **Settings → Domains**.
3. Dans le champ **Add Domain**, tapez `syncrolum.com` → **Add**.
4. Vercel vous demande si vous voulez aussi ajouter `www.syncrolum.com` → acceptez. Les visiteurs tombant sur l'un seront redirigés vers l'autre (vous choisissez lequel est "canonical", par défaut la version sans www).

Vercel affiche alors les enregistrements DNS à ajouter. Ils ressemblent typiquement à :

**Pour `syncrolum.com` (apex / racine)** :

| Type | Nom | Valeur |
|---|---|---|
| `A`     | `@` (ou vide) | `76.76.21.21` *(valeur fournie par Vercel — à vérifier)* |

OU, selon la configuration moderne :

| Type | Nom | Valeur |
|---|---|---|
| `CNAME` | `@` | `cname.vercel-dns.com` |

**Pour `www.syncrolum.com`** :

| Type | Nom | Valeur |
|---|---|---|
| `CNAME` | `www` | `cname.vercel-dns.com` |

**🔑 Reprenez EXACTEMENT les valeurs affichées dans votre console Vercel** — notez-les sur un papier ou gardez l'onglet ouvert.

---

## Étape 2 — Ouvrir la zone DNS LWS

1. Connectez-vous à votre espace client LWS : https://panel.lws.fr/
2. **Mes domaines** → cliquez sur `syncrolum.com`.
3. Trouvez l'onglet **Zone DNS** (ou **Gérer la zone DNS**).

Vous voyez une liste d'enregistrements. Ne touchez pas aux lignes suivantes si elles existent :

- `MX` (routage email)
- `TXT` contenant `v=spf1`, `v=DKIM1`, `v=DMARC1`
- `CNAME` sur `mail`, `autodiscover`, `webmail`, etc.

---

## Étape 3 — Ajouter les enregistrements Vercel

### 3a. Enregistrement pour le domaine racine

Dans LWS, cliquez sur **Ajouter un enregistrement**.

- **Type** : celui que Vercel a demandé (`A` ou `CNAME`).
- **Nom / Sous-domaine** :
  - Si LWS vous demande "le nom" : laissez vide, ou mettez `@`.
  - Certaines interfaces mettent déjà `.syncrolum.com` à la fin, dans ce cas vraiment laisser vide.
- **Valeur / Cible** : la valeur affichée par Vercel.
- **TTL** : laissez par défaut (3600 ou "auto").

### 3b. Enregistrement pour `www`

Même procédure, mais :

- **Type** : `CNAME`
- **Nom / Sous-domaine** : `www`
- **Valeur / Cible** : `cname.vercel-dns.com` (ou ce que Vercel indique)

### 3c. (Optionnel) Supprimer l'enregistrement A existant pointant vers LWS

Si vous aviez déjà un site web sur LWS pour `syncrolum.com`, un `A` ou `CNAME` sur la racine pointait vers un hébergement LWS. Il faut le **remplacer** par celui que vous ajoutez pour Vercel (sinon vous aurez un conflit).

Si le site LWS doit cohabiter : ce n'est pas supporté par Vercel pour le même nom. Choisir un seul hébergeur par nom.

---

## Étape 4 — Attendre la propagation DNS

- La propagation prend typiquement **5 minutes à 1 heure**, parfois jusqu'à 24 h selon les FAI.
- Pour vérifier :

```bash
# Linux / Mac / Git Bash
dig syncrolum.com +short
dig www.syncrolum.com +short

# Ou utiliser https://dnschecker.org/ en ligne
```

Les valeurs doivent correspondre à ce que vous avez mis.

Dans Vercel → **Settings → Domains**, à côté de chaque domaine, un badge passe de **⚠️ Invalid Configuration** à **✅ Valid Configuration** une fois la propagation faite.

---

## Étape 5 — HTTPS activé automatiquement

Dès que la propagation est OK, Vercel émet automatiquement un **certificat SSL via Let's Encrypt**. Aucun paramétrage de votre côté. Le certificat se renouvelle tout seul.

Vérifier dans un navigateur :

```
https://syncrolum.com → charge Syncrolum avec le cadenas vert
https://www.syncrolum.com → redirige vers https://syncrolum.com (ou l'inverse selon votre choix)
http://syncrolum.com → redirige automatiquement en https
```

---

## Étape 6 — Mettre à jour les URL dans Syncrolum

Dans Vercel → **Settings → Environment Variables**, mettre à jour :

- `APP_URL="https://syncrolum.com"`

Puis **redéployer** (Deployments → `⋯` → Redeploy).

Ceci garantit que :
- Les liens dans les emails pointent vers le bon domaine.
- Les callbacks OAuth (Google, …) retournent au bon endroit.

---

## Problèmes fréquents

| Symptôme | Cause probable | Solution |
|---|---|---|
| Vercel reste "Invalid Configuration" après 1 h | Enregistrement DNS mal saisi | Vérifier avec `dig`, re-saisir sans espace parasite |
| Boucle de redirection | Deux enregistrements concurrents (A LWS + CNAME Vercel) | Supprimer l'ancien enregistrement LWS |
| Les emails ne marchent plus | Un MX ou TXT a été supprimé par erreur | Restaurer depuis l'historique DNS LWS (ou support LWS) |
| HTTPS en erreur après propagation | Certificat pas encore émis | Attendre 10 min, Vercel réessaie tout seul |
| `www` ne marche pas | `CNAME www → cname.vercel-dns.com` manquant | Ajouter l'enregistrement |

---

## Sauvegarde recommandée

**Avant** de modifier la zone DNS LWS, prenez une capture d'écran de la zone complète ou exportez-la si LWS le permet. Ça vous permet de revenir en arrière en 2 min si quelque chose se passe mal.
