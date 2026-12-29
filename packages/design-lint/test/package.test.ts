import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Linter } from 'eslint';
import cases from './cases.json';

// Packs the package as the release workflow does, unpacks it into the
// node_modules of an empty consumer, and lints every fixture of every rule with
// the packed ESLint plugin and the packed Biome plugins.
const packageDir = join(import.meta.dir, '..');
const biome = join(packageDir, 'node_modules/.bin/biome');
const rules = Object.keys(cases) as (keyof typeof cases)[];
const fixtures = [
  ...new Set(Object.values(cases).flatMap(({ valid, invalid }) => [...valid, ...invalid])),
];

let consumer: string;
let installed: string;
let manifest: { exports: Record<string, string> };
let plugin: typeof import('../eslint/index.js').default;

async function run(command: string[], cwd: string) {
  const proc = Bun.spawn(command, { cwd, stdout: 'pipe', stderr: 'pipe' });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { exitCode, stdout, stderr };
}

beforeAll(async () => {
  consumer = await mkdtemp(join(tmpdir(), 'vendure-design-lint-package-'));
  installed = join(consumer, 'node_modules/@vendure-io/design-lint');
  await mkdir(installed, { recursive: true });
  const packed = await run(['bun', 'pm', 'pack', '--destination', consumer, '--quiet'], packageDir);
  expect(packed.exitCode, packed.stderr).toBe(0);
  const [tarball] = (await readdir(consumer)).filter((file) => file.endsWith('.tgz'));
  const unpacked = await run(
    ['tar', '-xzf', join(consumer, tarball ?? ''), '--strip-components=1', '-C', installed],
    consumer,
  );
  expect(unpacked.exitCode, unpacked.stderr).toBe(0);
  manifest = await Bun.file(join(installed, 'package.json')).json();
  plugin = (await import(Bun.resolveSync('@vendure-io/design-lint/eslint', consumer))).default;
  await Promise.all(
    fixtures.map((code, index) => Bun.write(join(consumer, `src/${index}.tsx`), code)),
  );
});

afterAll(async () => {
  await rm(consumer, { recursive: true, force: true });
});

function eslintCounts(rule: string) {
  return fixtures.map((code) => {
    const messages = new Linter().verify(code, [
      {
        plugins: { '@vendure-io/design': plugin },
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        rules: { [`@vendure-io/design/${rule}`]: 'error' },
      },
    ]);
    expect(messages.filter((message) => message.fatal)).toEqual([]);
    return messages.length;
  });
}

// Every plugin of one severity in one run, as a consumer loads them. The message
// in the packed plugin tells which rule a diagnostic comes from.
async function biomeCounts(severity: 'error' | 'warn') {
  const configDir = join(consumer, severity);
  const ruleOfMessage = new Map<string, string>();
  const plugins = await Promise.all(
    rules.map(async (rule) => {
      const entry = `./biome/${rule}${severity === 'warn' ? '-warn' : ''}`;
      const path = join(installed, manifest.exports[entry] ?? '');
      for (const [, message] of (await Bun.file(path).text()).matchAll(/message="([^"]*)"/g)) {
        ruleOfMessage.set(message ?? '', rule);
      }
      return path;
    }),
  );
  await Bun.write(
    join(configDir, 'biome.json'),
    JSON.stringify({ plugins, linter: { enabled: true, rules: { recommended: false } } }),
  );
  const { stdout, stderr, exitCode } = await run(
    [
      biome,
      'lint',
      '--reporter=github',
      '--max-diagnostics=none',
      '--config-path',
      configDir,
      'src',
    ],
    consumer,
  );
  expect(exitCode, stderr).toBe(severity === 'warn' ? 0 : 1);
  const counts = new Map(rules.map((rule) => [rule as string, fixtures.map(() => 0)]));
  for (const line of stdout.split('\n').filter((text) => text.startsWith('::'))) {
    const [, level, index, message = ''] =
      /^::(\w+) title=plugin,file=.*?(\d+)\.tsx,[^:]*::(.*)$/.exec(line) ?? [];
    // A plugin that fails to load or to run reports a notice instead.
    expect(level, line).toBe(severity === 'warn' ? 'warning' : 'error');
    const ruleCounts = counts.get(ruleOfMessage.get(message) ?? '');
    expect(ruleCounts, line).toBeDefined();
    if (ruleCounts) {
      ruleCounts[Number(index)] = (ruleCounts[Number(index)] ?? 0) + 1;
    }
  }
  return counts;
}

describe('the packed package', () => {
  test('exports the ESLint plugin and both Biome variants of every rule', async () => {
    expect(Object.keys(manifest.exports).sort()).toEqual(
      [
        '.',
        './eslint',
        ...rules.flatMap((rule) => [`./biome/${rule}`, `./biome/${rule}-warn`]),
      ].sort(),
    );
    for (const file of Object.values(manifest.exports)) {
      expect(await Bun.file(join(installed, file)).exists(), file).toBe(true);
    }
    expect(Object.keys(plugin.rules).sort()).toEqual([...rules].sort());
  });

  test('reports every fixture alike in ESLint and both Biome variants', async () => {
    const [error, warn] = await Promise.all([biomeCounts('error'), biomeCounts('warn')]);
    for (const rule of rules) {
      const eslint = eslintCounts(rule);
      const differences = fixtures
        .map((code, index) => ({
          rule,
          code,
          eslint: eslint[index],
          error: error.get(rule)?.[index],
          warn: warn.get(rule)?.[index],
        }))
        .filter((count) => count.eslint !== count.error || count.eslint !== count.warn);
      expect(differences).toEqual([]);
      for (const code of cases[rule].invalid) {
        expect(eslint[fixtures.indexOf(code)], code).toBe(1);
      }
    }
  }, 60_000);
});
