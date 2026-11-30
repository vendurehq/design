import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expandExports } from './api-report.ts';

const files = (dir: string) =>
  ({
    './src/components/atoms': [
      './src/components/atoms/button.tsx',
      './src/components/atoms/button.test.tsx',
      './src/components/atoms/label-swap.tsx',
    ],
    './src/components/molecules': [
      './src/components/molecules/money.tsx',
      './src/components/molecules/data-table/data-table.tsx',
    ],
  })[dir] ?? [];

describe('expandExports', () => {
  test('a pattern lists every published file it matches, nested ones too', () => {
    const entries = expandExports(
      {
        './components/atoms/*': './src/components/atoms/*.tsx',
        './components/molecules/*': './src/components/molecules/*.tsx',
      },
      files,
    );
    expect(entries.map((e) => e.subpath)).toEqual([
      './components/atoms/button',
      './components/atoms/label-swap',
      './components/molecules/data-table/data-table',
      './components/molecules/money',
    ]);
  });

  test('a null export hides a path the pattern would expose', () => {
    const entries = expandExports(
      {
        './components/atoms/*': './src/components/atoms/*.tsx',
        './components/atoms/label-swap': null,
      },
      files,
    );
    expect(entries.map((e) => e.subpath)).toEqual(['./components/atoms/button']);
  });

  test('a null pattern hides the files under it', () => {
    const exportsMap = {
      './components/molecules/*': './src/components/molecules/*.tsx',
      './components/molecules/data-table/*': null,
    };
    const reversed = Object.fromEntries(Object.entries(exportsMap).reverse());
    for (const map of [exportsMap, reversed]) {
      expect(expandExports(map, files).map((e) => e.subpath)).toEqual([
        './components/molecules/money',
      ]);
    }
  });

  test('a more specific key exposes a path under a null pattern', () => {
    const entries = expandExports(
      {
        './components/*': null,
        './components/atoms/*': './src/components/atoms/*.tsx',
        './components/money': './src/components/molecules/money.tsx',
      },
      files,
    );
    expect(entries.map((e) => e.subpath)).toEqual([
      './components/atoms/button',
      './components/atoms/label-swap',
      './components/money',
    ]);
  });

  test('a conditional export uses its types target', () => {
    const entries = expandExports(
      { '.': { types: './dist/index.d.ts', default: './dist/index.js' } },
      files,
    );
    expect(entries).toEqual([{ subpath: '.', file: './dist/index.d.ts' }]);
  });
});

/**
 * Reads the committed reports, so it does not share the matching code with
 * `expandExports`. No package re-exposes a path under one of its `null`
 * patterns; if one does, this check has to learn Node's precedence rule.
 */
describe('committed API reports', () => {
  for (const name of ['ui', 'design-tokens', 'design-lint']) {
    test(`${name} lists no import path its exports hide`, () => {
      const dir = join(import.meta.dir, '..', 'packages', name);
      const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
      const hidden = Object.entries(manifest.exports)
        .filter(([, target]) => target === null)
        .map(([key]) => new RegExp(`^${key.replaceAll('.', '\\.').replace('*', '.+')}$`));
      const report = readFileSync(join(dir, 'api-report.md'), 'utf8');
      const listed = [...report.matchAll(/^- `([^`]+)` →/gm)].map(
        (m) => `.${(m[1] as string).slice(manifest.name.length)}`,
      );
      expect(listed.length).toBeGreaterThan(0);
      expect(listed.filter((path) => hidden.some((pattern) => pattern.test(path)))).toEqual([]);
    });
  }
});
