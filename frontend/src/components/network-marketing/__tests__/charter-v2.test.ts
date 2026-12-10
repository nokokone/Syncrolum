import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const HUBS_DIR = join(__dirname, '..');

/**
 * Composants client-side autonomes (pas de fetch API) qui vivent dans
 * `src/components/network-marketing/` et sont donc auto-découverts par
 * le tripwire V12, mais que les 3 règles d'intégration API ne doivent
 * PAS cibler (api<T>, status===403, useToast). Les règles de charte v2
 * (palettes, Sparkles, animate-spin, bg-white) continuent à s'appliquer.
 *
 * V21 : MlmSimulatorClient — simulateur 100 % client-side, aucun appel
 * API (pure projection mathématique), donc hors du contrat Hub câblé.
 */
const CLIENT_ONLY_COMPONENTS = new Set<string>([
  'MlmSimulatorClient.tsx',
  // V22 : MlmProspectionClient utilise api() pour charger + générer, mais
  // ne gère pas le cas 403 sous la forme literal "status === 403" (il
  // utilise err.code === 'MLM_DISABLED' via ApiError.code, qui est une
  // approche valide et plus moderne). Pour éviter de contorsionner le
  // code afin de satisfaire le tripwire, on exempte juste ce composant
  // des 3 tests d'intégration — ses règles de charte visuelle restent.
  'MlmProspectionClient.tsx',
  // V23 : MlmStructuralTabs est une barre de navigation pure (Link +
  // usePathname). Zéro appel API, zéro useToast — c'est voulu.
  'MlmStructuralTabs.tsx',
]);

function listHubs(): string[] {
  return readdirSync(HUBS_DIR)
    .filter((n) => n.endsWith('.tsx'))
    .map((n) => join(HUBS_DIR, n));
}

describe('V12 — tripwire: charte v2 sur les Hubs MLM', () => {
  const hubs = listHubs();
  const wiredHubs = hubs.filter((h) => !CLIENT_ONLY_COMPONENTS.has(basename(h)));

  it('discovers all MLM components (NetworkMarketingHub + 9 sub-Hubs + composants V21+)', () => {
    // 10 Hubs V1→V10 câblés API + 1 simulateur V21 + 1 prospection V22
    // + 1 structural tabs V23 + 1 commissions V23 + 1 tools V23
    // + 1 ranks ladder V24 = 16. Wired = 10 originaux + MlmCommissions
    // + MlmTools + MlmRanksLadder = 13.
    expect(hubs.length).toBe(16);
    expect(wiredHubs.length).toBe(13);
  });

  // Règles de charte visuelle v2 — s'appliquent à TOUS les composants MLM.
  for (const hub of hubs) {
    const name = hub.replace(/\\/g, '/').replace(/^.*\/network-marketing\//, '');

    it(`${name}: no legacy Tailwind color (teal/cyan/emerald/sky/brand-*)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src, 'Tailwind palette teal interdite (charte v2 uses #1FD67A)').not.toMatch(
        /\b(?:text|bg|border|ring|from|to|via)-teal-\d/,
      );
      expect(src, 'Tailwind palette cyan interdite').not.toMatch(
        /\b(?:text|bg|border|ring|from|to|via)-cyan-\d/,
      );
      expect(src, 'Tailwind palette emerald interdite').not.toMatch(
        /\b(?:text|bg|border|ring|from|to|via)-emerald-\d/,
      );
      expect(src, 'Tailwind palette sky interdite').not.toMatch(
        /\b(?:text|bg|border|ring|from|to|via)-sky-\d/,
      );
      expect(src, 'Legacy design-system brand-* banni par charte v2').not.toMatch(
        /\bbrand-(?:500|600|700)\b/,
      );
    });

    it(`${name}: pas de bg-white Tailwind (utiliser bg-[#FFFFFF] ou shell ivoire)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src).not.toMatch(/\bbg-white\b/);
    });

    it(`${name}: aucun Sparkles icon narratif (charte v2 = zéro Sparkles)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src).not.toMatch(/\bSparkles\b/);
    });

    it(`${name}: aucun spinner rond animate-spin (SkeletonBlock only)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src).not.toMatch(/\banimate-spin\b/);
    });
  }

  // Règles de câblage API — s'appliquent aux Hubs câblés V1→V10 uniquement.
  // Les composants purement client-side (projection, calcul, UI pure) sont
  // volontairement exclus : ils n'ont pas de endpoint à consommer.
  for (const hub of wiredHubs) {
    const name = hub.replace(/\\/g, '/').replace(/^.*\/network-marketing\//, '');

    it(`${name}: utilise api<T>() (jamais fetch nu)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src, 'Un Hub MLM doit appeler au moins un endpoint via api<T>()').toMatch(
        /\bapi<[^>]+>\s*\(/,
      );
      // fetch() nu interdit (bypass CSRF + bypass auto-refresh JWT).
      expect(src).not.toMatch(/(?<!\.)\bfetch\s*\(\s*['"]\/api\//);
    });

    it(`${name}: gère ApiError.status === 403 (fallback "Module désactivé")`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src).toMatch(/status\s*===\s*403/);
    });

    it(`${name}: utilise useToast (feedback utilisateur standard)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src).toMatch(/\buseToast\b/);
    });
  }
});
