# Charte Syncrolum v2 — mapping Stitch v1 → v2

Les 258 écrans Stitch utilisent majoritairement la palette v1 (teal + slate) alors que la charte v2 "Ivoire & Sombre Verdâtre" a été figée par l'utilisateur après coup. Ce mapping est appliqué AUTOMATIQUEMENT au moment du port de chaque page.

**Règle d'or** : 1 CTA primaire par vue en signature green `#1FD67A`. Les surfaces sombres (Super Admin, strategic panels) passent en `#0E1512` vert-sombre avec radial-gradient dot pattern.

## Table de correspondance

| Stitch v1 | Charter v2 | Rôle |
|---|---|---|
| `#14B8A6` | `#1FD67A` | primary-accent teal → signature green |
| `#0D9488` | `#19BE6B` | primary teal → signature green hover |
| `#0F766E` | `#0B5D35` | primary-hover deep teal → signature green ink |
| `#059669` | `#1FD67A` | emerald-600 success → signature green |
| `#047857` | `#0B5D35` | emerald-700 success text → signature green ink |
| `#F0FDFA` | `#F4F1EA` | primary-surface teal pale → ivoire canvas |
| `#ECFDF5` | `rgba(31,214,122,0.14)` | success surface pale → signature green tint |
| `#F1F5F9` | `#F4F1EA` | surface-muted slate → ivoire canvas |
| `#F8FAFC` | `#FAF8F4` | canvas-bg slate → ivoire elevated |
| `#FFFFFF` | `#F9F7F2` | white card → shell ivory (choose per context) |
| `#0F172A` | `#0E1512` | sidebar-agency slate-900 → dark panel vert sombre |
| `#1E293B` | `#151F1B` | sidebar-agency-hover slate-800 → dark panel elevated |
| `#475569` | `#4A5550` | text-secondary slate-600 → ink secondary |
| `#64748B` | `#6E7A74` | text-muted slate-500 → ink muted |
| `#94A3B8` | `#9AA6A0` | placeholder slate-400 → muted / on-dark muted |
| `#CBD5E1` | `#9AA6A0` | sidebar-agency-text slate-300 → on-dark muted |
| `#E2E8F0` | `#E3DDD2` | border-subtle slate-200 → ivoire border |
| `#DC2626` | `#DC2626` | destructive red → kept |
| `#B91C1C` | `#B91C1C` | destructive red deep → kept |
| `#FEF2F2` | `#FEF2F2` | error-surface → kept |
| `#D97706` | `#D97706` | warning amber → kept |
| `#92400E` | `#92400E` | warning deep → kept |
| `#FFFBEB` | `#FFFBEB` | warning-surface → kept |

## Rayons (déjà cohérents)

| Stitch | Charter v2 | Usage |
|---|---|---|
| `rounded-xl` (12px) | 12px control radius | boutons, inputs |
| `rounded-2xl` (16px) | 20px panel radius | cards (ajuster `2xl`→`[20px]`) |
| `rounded-3xl` (24px) | 24px shell radius | shells auth / strategic panels |
| `rounded-full` | `rounded-full` | badges, avatars, pills |

## Typographie (déjà cohérente)

| Stitch token | Charter v2 équivalent |
|---|---|
| `font-headline-h1` | `text-[48px] font-bold tracking-tight` |
| `font-body-default` | `text-sm` (Inter) |
| `font-body-compact` | `text-xs` (Inter) |
| `font-code-snippet` | `font-mono text-[10px] uppercase tracking-widest` (= LABEL_CLASSES.eyebrow) |
| `font-caption` | `text-[11px]` |

## Classes Stitch custom → charter

| Stitch class | Charter équivalent (ou via globals.css override) |
|---|---|
| `bg-canvas-bg` | `bg-[#F4F1EA]` ou utilitaire `.shell-ivory` |
| `bg-card-bg` | `bg-[#F9F7F2]` (card) ou `bg-white` selon contexte |
| `bg-sidebar-agency` | `bg-[#0E1512]` (dark panel charter) |
| `bg-primary-accent` | `bg-[#1FD67A]` (signature green) |
| `bg-primary-surface` | `bg-[rgba(31,214,122,0.14)]` (signature green tint) |
| `bg-surface-muted` | `bg-[#F4F1EA]` ou `bg-[#FAF8F4]` |
| `bg-border-subtle` | `bg-[#E3DDD2]` |
| `text-primary` | `text-[#1FD67A]` (ou `text-[#0B5D35]` sur ivoire) |
| `text-on-surface` | `text-[#0E1512]` (ink primary) |
| `border-border-subtle` | `border-[#E3DDD2]` |

## Procédure de port d'un écran Stitch

1. Ouvrir `screens/<slug>__<nodeId>.html`
2. Appliquer le search-replace du tableau ci-dessus (hex + classes custom)
3. Remplacer les `rounded-2xl` par `rounded-[20px]` (panel charter) quand c'est un panneau ; garder `rounded-xl` pour les contrôles
4. Les Material Icons Stitch (`span.material-symbols-outlined`) → `lucide-react` équivalents (`<LayoutDashboard />`, `<Users />`, etc.)
5. Importer les presets depuis `syncrolumDesignSystem.ts` plutôt que d'inliner les classes à chaque fois (`BUTTON_CLASSES.primary`, `CARD_CLASSES.shell`, `LABEL_CLASSES.eyebrow`, …)
6. Pour une strategic panel : `panel-strategic` utility OU `PANEL_CLASSES.strategic` + `panelStrategicStyle`
7. Vérifier : 1 seule CTA primaire par vue. Si 2, promouvoir l'une en `secondary` (outline ink)

## Registre des écrans déjà portés (charte v2)

| Écran Stitch | Fichier porté | Status |
|---|---|---|
| 02 — Auth : Inscription & Connexion Split-View Ivoire | `frontend/src/components/auth/IvoryAuthSplitView.tsx` | ✅ fait (commit 18787bb, pastée par user) |
| Shell admin | `frontend/src/components/admin/AdminLayout.tsx` | ✅ aligné charter |
| Shell app tenant | `frontend/src/app/[locale]/app/layout.tsx` | ✅ aligné charter |
| Shell agency | `frontend/src/app/[locale]/agency/layout.tsx` | ✅ aligné charter |
| Shell platform (Super Admin) | `frontend/src/components/platform/PlatformLayout.tsx` | ✅ aligné charter (dark panel + dot pattern) |

## Écrans Stitch téléchargés mais non encore portés

| Écran Stitch | Page cible dans l'app | Priorité |
|---|---|---|
| 00 — Design System | (référence seulement — [`.planning/stitch/DESIGN_SYSTEM_v2.html`](DESIGN_SYSTEM_v2.html)) | 📘 doc |
| 01 — Launchpad & Checklist d'activation | `app/[locale]/app/launchpad/page.tsx` | 🟢 haute |
| 01 — Tableau de bord Sous-Compte | `app/[locale]/app/dashboard/page.tsx` | 🟢 haute |
| 02 — Inscription & Connexion Multi-Tenant | `app/[locale]/(auth)/signup/page.tsx` | 🟢 haute |
| 02 — Assistant Interactif 10 Étapes | `app/[locale]/(auth)/onboarding/page.tsx` | 🟡 moyenne |
| 02 — Tableau de bord Agence (Vue Master) | `app/[locale]/agency/page.tsx` | 🟢 haute |
| 04 — Gestion des Sous-Comptes Clients | `app/[locale]/agency/sub-accounts/page.tsx` | 🟡 moyenne |
| 31 — Admin Locataire Vue d'Ensemble | `app/[locale]/admin/dashboard/page.tsx` (déjà là, à enrichir) | 🟡 moyenne |
| 32 — Admin Locataire Gouvernance Modules & RBAC | `app/[locale]/admin/rbac/page.tsx` | 🟡 moyenne |
| 33 — Super Admin Command Center Global | `app/[locale]/platform/dashboard/page.tsx` (déjà là, à enrichir) | 🔵 basse |
| 33 — Super Admin Registre Complet des Locataires | `app/[locale]/platform/tenants/page.tsx` | 🟡 moyenne |
| 34 — Super Admin Owner Vault & Root Security | `app/[locale]/platform/owner-vault/page.tsx` (déjà là, à enrichir) | 🟡 moyenne |
| 35 — Super Admin Kill Switch | modale à ajouter dans `platform/features/page.tsx` | 🟡 moyenne |
| 35 — Super Admin Gouvernance Tenant 360° | `app/[locale]/platform/tenants/[id]/page.tsx` | 🟡 moyenne |

## Écrans Stitch non encore téléchargés : 243

Voir [`CATALOG.md`](CATALOG.md) pour la liste exhaustive par préfixe numérique.
