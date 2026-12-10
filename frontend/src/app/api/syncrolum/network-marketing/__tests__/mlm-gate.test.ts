import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MLM_ROOT = join(__dirname, '..');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) {
      if (name === '__tests__') continue;
      walk(p, out);
    } else if (name === 'route.ts') {
      out.push(p);
    }
  }
  return out;
}

describe('V11 — tripwire: MLM gate on every /network-marketing/* route', () => {
  const routes = walk(MLM_ROOT);

  it('discovers at least the 15 routes shipped V1→V10', () => {
    expect(routes.length).toBeGreaterThanOrEqual(15);
  });

  for (const routePath of routes) {
    const rel = routePath
      .replace(/\\/g, '/')
      .replace(/^.*\/network-marketing\//, 'network-marketing/');

    it(`${rel} imports requireMlmUserAndOrg (not requireUserAndOrg)`, () => {
      const src = readFileSync(routePath, 'utf8');
      // Positive: the MLM gate helper is used.
      expect(src).toMatch(/\brequireMlmUserAndOrg\b/);
      // Negative: the bare helper (sans gate) is NOT imported directly —
      // the only legitimate requireUserAndOrg call path is through
      // requireMlmUserAndOrg, which lives in the local _helpers.
      expect(src).not.toMatch(/import\s*\{[^}]*\brequireUserAndOrg\b[^}]*\}\s*from/);
    });
  }
});
