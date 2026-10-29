# Sécurité de Syncrolum

Document factuel des **protections effectivement mises en œuvre** dans le code, et des **limites connues** à combler avant mise en production commerciale.

> **Avertissement** : Syncrolum n'a pas fait l'objet d'un audit de sécurité externe. Ce document liste ce qui est *implémenté*, non une garantie "sans faille".

---

## Authentification & sessions

| Mécanisme | Implémentation | Fichier |
|---|---|---|
| Hash mot de passe | bcryptjs (coût 12) | `frontend/src/lib/server/auth.ts` |
| Banlist mots de passe courants | Liste statique + `isBanned()` | `frontend/src/lib/server/auth/banned-passwords.ts` |
| HiBP compromise check | API Have I Been Pwned (k-anon) | `frontend/src/lib/server/auth/hibp.ts` |
| Longueur min | 10 caractères par défaut (configurable `AUTH_PASSWORD_MIN_LENGTH`) | `frontend/src/app/api/auth/signup/route.ts` |
| JWT access token | 15 min, HS256, signé avec `JWT_SECRET` | `frontend/src/lib/server/auth.ts` |
| JWT refresh token | 7 jours, rotation à chaque usage, lock anti-replay | `frontend/src/lib/server/auth/refresh-lock.ts` |
| Cookies | `httpOnly`, `secure`, `sameSite=lax`, prefix configurable | `frontend/src/lib/server/auth.ts` |
| CSRF | Double-submit (header `x-csrf-token` + cookie) | `verifyCsrf()` dans `auth.ts` |
| Lockout | Après N échecs par IP+email, timeout exponentiel | `frontend/src/lib/server/auth/lockout.ts` |
| Timing-parity | `dummyBcryptCompare()` sur signup/login no-user branch | `frontend/src/lib/server/auth/dummy-bcrypt.ts` |
| Rate-limit | Upstash (si configuré), sliding window par email | `frontend/src/lib/server/middleware/rate-limit-by-email.ts` |

**Enumération résistante** : signup et forgot-password renvoient toujours la même réponse, qu'un compte existe ou non.

---

## Validation entrées & requêtes

- **Zod** sur chaque route API pour valider le body.
- **Prisma** : requêtes paramétrées (pas d'injection SQL possible via l'ORM).
- Les champs texte retournés aux utilisateurs sont encodés automatiquement par React (anti-XSS).
- Les champs HTML stockés (`notes` sur Contact) doivent être **sanitisés côté serveur** avant persistence si vous les exposez — slot prévu, à implémenter si besoin (DOMPurify côté serveur).

---

## Autorisation & isolation multi-tenant

| Garde | Rôle | Fichier |
|---|---|---|
| `requireAuth()` | Vérifie la session utilisateur | `frontend/src/lib/server/middleware/index.ts` |
| `requireAdmin()` | Vérifie rôle ADMIN/SUPERADMIN | `frontend/src/lib/server/middleware/require-admin.ts` |
| `requireOrgRole()` | Vérifie appartenance à l'organisation + rôle | `frontend/src/lib/server/middleware/require-org-role.ts` |

**Multi-tenant** : toutes les tables CRM (`Contact`, `Deal`, `Pipeline`, `Task`, `Form`, `Campaign`, `Appointment`) ont une FK `organizationId`. Les API doivent **systématiquement** scoper par `organizationId` via `requireOrgRole()` — à **vérifier** sur chaque nouvelle route que vous écrivez.

**Index composites** `@@index([organizationId, ...])` prévus pour éviter les scans cross-tenant.

---

## Webhooks

| Protection | Détail | Fichier |
|---|---|---|
| Vérification HMAC | Raw-body vérifié avant parse (ordering strict) | `frontend/src/lib/server/webhook/` |
| Idempotence | Table `WebhookLog` avec unique `(externalId, eventType)` | `prisma/schema.prisma` |
| Rate-limit | Via Upstash | — |
| Outbox | Side-effects non bloquants (évite les timeouts Neon) | `frontend/src/lib/server/outbox/` |

---

## Infrastructure & secrets

- Secrets **jamais** dans le code (variables d'env Vercel).
- Validation au boot avec `env.ts` + Zod (`frontend/src/lib/server/env.ts`).
- JWT_SECRET refusé s'il est trop court ou ressemble à un placeholder.
- `.env.local` dans `.gitignore` + tripwire CI (dans le starter) qui alerte si une clé fuite.

---

## Headers de sécurité

Appliqués via `frontend/next.config.ts` sur toutes les réponses :

| Header | Valeur |
|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` |
| `X-DNS-Prefetch-Control` | `off` |

**CSP** n'est pas encore activée (le site rend du HTML avec des scripts inline Next). Ajouter via middleware dès que vous êtes stable (`frontend/middleware.ts`).

---

## Logs & observabilité

- Logs structurés JSON via `log` (`frontend/src/lib/server/observability/log.ts`).
- Chaque requête a un `requestId` injecté dans tous les logs (`makeRequestContext()`).
- **Jamais** de mot de passe, token, ou secret dans les logs (code review automatique recommandé).
- Sentry (optionnel) : erreurs + traces, PII filtrée côté client.
- Audit log admin (`AdminAction` table) sur toute action back-office.

---

## Erreurs non exposées

- En production, les erreurs 500 renvoient un message générique (pas de stacktrace).
- Les erreurs de validation renvoient 400 avec `issues` Zod (champ par champ) — information volontairement contrôlée.

---

## Limites connues à corriger avant production

| # | Limite | Mitigation |
|---|---|---|
| 1 | Pas de **CSP** | Ajouter via middleware + nonce |
| 2 | Pas de **MFA** / 2FA | Prévu, non implémenté. Lib à ajouter : `otplib` |
| 3 | `notes` HTML non sanitizé | DOMPurify côté serveur sur `Contact.notes` |
| 4 | Pas de **captcha** sur `/signup` et `/contact` | hCaptcha ou Turnstile recommandés contre bots |
| 5 | Pas d'**export GDPR** utilisateur | À implémenter : route `/api/syncrolum/export-my-data` |
| 6 | Pas de **suppression définitive** utilisateur | À implémenter : `DELETE /api/auth/me` avec purge PII |
| 7 | Textes **légaux placeholders** | Faire valider par juriste |
| 8 | Pas d'**audit externe** | Pentest avant mise en production commerciale sérieuse |
| 9 | **Backups Neon** | Plan Pro Neon ou cron pg_dump → S3 |
| 10 | **CORS** | Par défaut same-origin ; vérifier `ALLOWED_ORIGINS` si API publique |

---

## Checklist avant mise en production

- [ ] Variables d'env production renseignées dans Vercel
- [ ] `JWT_SECRET` ≥ 48 bytes, généré avec `openssl rand -base64 48`
- [ ] `ENCRYPTION_KEY` généré et stocké
- [ ] HTTPS activé (automatique sur Vercel)
- [ ] Headers de sécurité vérifiés (https://securityheaders.com)
- [ ] Rate-limit activé (Upstash configuré)
- [ ] Email de vérification fonctionne (Resend)
- [ ] CGU + Politique de confidentialité validées
- [ ] Backup DB automatisé
- [ ] Monitoring Sentry activé
- [ ] Compte superadmin promu (`pnpm db:make-superadmin`)
- [ ] DNS + HTTPS corrects sur `syncrolum.com`
- [ ] Test d'inscription + connexion + logout en prod
