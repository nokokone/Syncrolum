import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const HUBS_DIR = join(__dirname, '..');

function listHubs(): string[] {
  return readdirSync(HUBS_DIR)
    .filter((n) => n.endsWith('.tsx'))
    .map((n) => join(HUBS_DIR, n));
}

// V13 — NetworkMarketingRefonteView est un composant client encore mock
// (handlers locaux, pas d'appel api()). Il reste soumis aux checks charte
// visuelle (palette, bg-white, Sparkles, spinner) mais pas aux checks
// backend-first (api / 403 / useToast) qui arriveront V14+.
const WIRED_HUBS_SKIP = new Set(['NetworkMarketingRefonteView.tsx']);

describe('V12 — tripwire: charte v2 sur les Hubs MLM', () => {
  const hubs = listHubs();

  it('discovers at least 10 Hubs MLM (V1→V10 câblés + éventuelles refontes)', () => {
    expect(hubs.length).toBeGreaterThanOrEqual(10);
  });

  for (const hub of hubs) {
    const name = hub.replace(/\\/g, '/').replace(/^.*\/network-marketing\//, '');
    const isWiredHub = !WIRED_HUBS_SKIP.has(name);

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

    it.skipIf(!isWiredHub)(`${name}: utilise api<T>() (jamais fetch nu)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src, 'Un Hub MLM doit appeler au moins un endpoint via api<T>()').toMatch(
        /\bapi<[^>]+>\s*\(/,
      );
      // fetch() nu interdit (bypass CSRF + bypass auto-refresh JWT).
      expect(src).not.toMatch(/(?<!\.)\bfetch\s*\(\s*['"]\/api\//);
    });

    it.skipIf(!isWiredHub)(
      `${name}: gère ApiError.status === 403 (fallback "Module désactivé")`,
      () => {
        const src = readFileSync(hub, 'utf8');
        expect(src).toMatch(/status\s*===\s*403/);
      },
    );

    it.skipIf(!isWiredHub)(`${name}: utilise useToast (feedback utilisateur standard)`, () => {
      const src = readFileSync(hub, 'utf8');
      expect(src).toMatch(/\buseToast\b/);
    });
  }
});
