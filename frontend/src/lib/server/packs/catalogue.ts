// Server-side catalogue of MLM packs. Config-driven to avoid a dedicated
// Prisma model until a fork needs per-org overrides; the route
// `/api/syncrolum/packs/catalogue` serves these rows scoped to every
// organization. A future migration can introduce a `Pack` Prisma model
// and merge org-specific rows on top of this baseline without breaking
// the client contract — keep PackCatalogueEntry stable.
import 'server-only';

export type PackTier = 'starter' | 'pro' | 'elite' | 'seasonal';
export type PackStatus = 'active' | 'draft' | 'archived';

export interface PackCatalogueEntry {
  id: string;
  name: string;
  pitch: string;
  priceFcfa: number;
  commissionPct: number;
  sales: number;
  status: PackStatus;
  monogram: string;
  tier: PackTier;
}

export const PACK_CATALOGUE: readonly PackCatalogueEntry[] = [
  {
    id: 'p-starter',
    name: 'Starter Terrain',
    pitch: 'Pack d’entrée · 30 min par jour',
    priceFcfa: 25_000,
    commissionPct: 25,
    sales: 48,
    status: 'active',
    monogram: 'ST',
    tier: 'starter',
  },
  {
    id: 'p-pro',
    name: 'Starter Pro (75K)',
    pitch: 'Pack Démarrage Pro + Licence RezoFlow 12 mois',
    priceFcfa: 75_000,
    commissionPct: 40,
    sales: 120,
    status: 'active',
    monogram: 'PR',
    tier: 'pro',
  },
  {
    id: 'p-elite',
    name: 'Elite Ambassadeur',
    pitch: 'Pack Elite + mentorat 1:1 Serge Kouassi',
    priceFcfa: 195_000,
    commissionPct: 42,
    sales: 14,
    status: 'active',
    monogram: 'EL',
    tier: 'elite',
  },
  {
    id: 'p-rentree',
    name: 'Prix Spécial Rentrée',
    pitch: 'Édition limitée · septembre-octobre 2026',
    priceFcfa: 55_000,
    commissionPct: 35,
    sales: 0,
    status: 'draft',
    monogram: 'RE',
    tier: 'seasonal',
  },
];
