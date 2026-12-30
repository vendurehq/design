import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Linter } from 'eslint';
import { layoutAlign, layoutGap, layoutPadding } from '../../ui/src/lib/layout-variants.ts';
import cases from './cases.json';

// Packs the package as the release workflow does, unpacks it into the
// node_modules of an empty consumer, and lints every fixture of every rule with
// the packed plugin in ESLint and Oxlint and with the packed Biome plugins.
const packageDir = join(import.meta.dir, '..');
const biome = join(packageDir, 'node_modules/.bin/biome');
const oxlint = join(packageDir, 'node_modules/.bin/oxlint');
const rules = Object.keys(cases) as (keyof typeof cases)[];
const fixtures = [
  ...new Set(Object.values(cases).flatMap(({ valid, invalid }) => [...valid, ...invalid])),
];

// Every combination of the props of a layout primitive, from the scale of
// @vendure-io/ui, with the replacement that the message must name.
const gaps = [['', 'none'], ...Object.entries(layoutGap).map(([name, token]) => [token, name])];
const aligns = [
  ['', 'stretch'],
  ...Object.entries(layoutAlign).map(([name, token]) => [token, name]),
];
const flexCases = gaps.flatMap(([gap, gapName]) =>
  aligns.flatMap(([align, alignName]) => {
    const props = `gap='${gapName}' align='${alignName}'`;
    return [
      { rule: 'prefer-inline', classes: ['flex', gap, align], tag: `<Inline ${props}>` },
      {
        rule: 'prefer-inline',
        classes: [align, 'flex-wrap', gap, 'flex-row', 'flex'],
        tag: `<Inline ${props} wrap>`,
      },
      { rule: 'prefer-stack', classes: [gap, 'flex-col', align, 'flex'], tag: `<Stack ${props}>` },
    ];
  }),
);
const layoutCases = [
  ...flexCases,
  ...Object.entries(layoutPadding).map(([name, token]) => ({
    rule: 'prefer-inset',
    classes: [token],
    tag: `<Inset padding='${name}'>`,
  })),
].map(({ rule, classes, tag }) => ({
  rule,
  tag,
  code: `const view = <div className='${classes.filter(Boolean).join(' ')}'><A /></div>;`,
}));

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
  await Promise.all(
    layoutCases.map(({ code }, index) => Bun.write(join(consumer, `layout/${index}.tsx`), code)),
  );
});

afterAll(async () => {
  await rm(consumer, { recursive: true, force: true });
});

type Severity = 'error' | 'warn';
type Report = { rule: string; index: number; message: string };

function eslintReports(sources: string[]): Report[] {
  return sources.flatMap((code, index) => {
    const messages = new Linter().verify(code, [
      {
        plugins: { '@vendure-io/design': plugin },
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        rules: Object.fromEntries(rules.map((rule) => [`@vendure-io/design/${rule}`, 'error'])),
      },
    ]);
    expect(messages.filter((message) => message.fatal)).toEqual([]);
    return messages.map(({ ruleId, message }) => ({
      rule: ruleId?.replace('@vendure-io/design/', '') ?? '',
      index,
      message,
    }));
  });
}

async function oxlintReports(severity: Severity, dir: string): Promise<Report[]> {
  const config = join(consumer, `oxlint-${severity}.json`);
  await Bun.write(
    config,
    JSON.stringify({
      jsPlugins: [{ name: '@vendure-io/design', specifier: '@vendure-io/design-lint/eslint' }],
      plugins: [],
      categories: { correctness: 'off' },
      rules: Object.fromEntries(rules.map((rule) => [`@vendure-io/design/${rule}`, severity])),
    }),
  );
  const { stdout, stderr, exitCode } = await run(
    [oxlint, '--format=json', '--config', config, dir],
    consumer,
  );
  expect(exitCode, stdout + stderr).toBe(severity === 'warn' ? 0 : 1);
  const { diagnostics } = JSON.parse(stdout) as {
    diagnostics: { code?: string; severity: string; filename: string; message: string }[];
  };
  return diagnostics.map((diagnostic) => {
    // A file that fails to parse reports a diagnostic without a rule.
    const rule = /^@vendure-io\/design\((.*)\)$/.exec(diagnostic.code ?? '')?.[1];
    expect(rule, JSON.stringify(diagnostic)).toBeDefined();
    expect(diagnostic.severity).toBe(severity === 'warn' ? 'warning' : 'error');
    const index = Number(/(\d+)\.tsx$/.exec(diagnostic.filename)?.[1]);
    return { rule: rule ?? '', index, message: diagnostic.message };
  });
}

// Every plugin of one severity in one run, as a consumer loads them. The message
// in the packed plugin tells which rule a diagnostic comes from. The message of a
// layout rule holds variables, so the text before the first one identifies it.
async function biomeReports(severity: Severity, dir: string): Promise<Report[]> {
  const configDir = join(consumer, `biome-${severity}`);
  const ruleOfMessage: [string, string][] = [];
  const plugins = await Promise.all(
    rules.map(async (rule) => {
      const entry = `./biome/${rule}${severity === 'warn' ? '-warn' : ''}`;
      const path = join(installed, manifest.exports[entry] ?? '');
      for (const [, text, snippet] of (await Bun.file(path).text()).matchAll(
        /message=(?:"([^"]*)"|`([^`$]*))/g,
      )) {
        ruleOfMessage.push([text ?? snippet ?? '', rule]);
      }
      return path;
    }),
  );
  await Bun.write(
    join(configDir, 'biome.json'),
    JSON.stringify({ plugins, linter: { enabled: true, rules: { recommended: false } } }),
  );
  const { stdout, stderr, exitCode } = await run(
    [biome, 'lint', '--reporter=github', '--max-diagnostics=none', '--config-path', configDir, dir],
    consumer,
  );
  expect(exitCode, stderr).toBe(severity === 'warn' ? 0 : 1);
  return stdout
    .split('\n')
    .filter((text) => text.startsWith('::'))
    .map((line) => {
      const [, level, index, message = ''] =
        /^::(\w+) title=plugin,file=.*?(\d+)\.tsx,[^:]*::(.*)$/.exec(line) ?? [];
      // A plugin that fails to load or to run reports a notice instead.
      expect(level, line).toBe(severity === 'warn' ? 'warning' : 'error');
      const rule = ruleOfMessage.find(([text]) => message.startsWith(text))?.[1];
      expect(rule, line).toBeDefined();
      return { rule: rule ?? '', index: Number(index), message };
    });
}

// ESLint first, then Oxlint and Biome in both severities.
async function everyEngine(sources: string[], dir: string) {
  const [oxlintError, oxlintWarn, biomeError, biomeWarn] = await Promise.all([
    oxlintReports('error', dir),
    oxlintReports('warn', dir),
    biomeReports('error', dir),
    biomeReports('warn', dir),
  ]);
  return { eslint: eslintReports(sources), oxlintError, oxlintWarn, biomeError, biomeWarn };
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

  test('reports every fixture alike in ESLint, Oxlint and Biome', async () => {
    const engines = await everyEngine(fixtures, 'src');
    const count = (reports: Report[], rule: string, index: number) =>
      reports.filter((report) => report.rule === rule && report.index === index).length;
    for (const rule of rules) {
      const differences = fixtures
        .map((code, index) => ({
          rule,
          code,
          eslint: count(engines.eslint, rule, index),
          oxlintError: count(engines.oxlintError, rule, index),
          oxlintWarn: count(engines.oxlintWarn, rule, index),
          biomeError: count(engines.biomeError, rule, index),
          biomeWarn: count(engines.biomeWarn, rule, index),
        }))
        .filter(({ rule: _rule, code: _code, eslint, ...others }) =>
          Object.values(others).some((other) => other !== eslint),
        );
      expect(differences).toEqual([]);
      for (const code of cases[rule].invalid) {
        expect(count(engines.eslint, rule, fixtures.indexOf(code)), code).toBe(1);
      }
    }
  }, 60_000);

  test('names the layout primitive with the same gap, alignment and wrap in every engine', async () => {
    const engines = await everyEngine(
      layoutCases.map(({ code }) => code),
      'layout',
    );
    const expected = layoutCases.map(({ rule, tag }, index) => ({
      rule,
      index,
      message: `Use ${tag} for this layout.`,
    }));
    for (const [engine, reports] of Object.entries(engines)) {
      const sorted = reports.toSorted((a, b) => a.index - b.index);
      expect({ engine, reports: sorted }).toEqual({ engine, reports: expected });
    }
  }, 60_000);

  test('the recommended config warns on the layout rules and keeps the other severities', () => {
    const configured = plugin.configs.recommended[0]?.rules ?? {};
    const warnings = Object.keys(configured).filter((rule) => configured[rule] === 'warn');
    expect(warnings.sort()).toEqual([
      '@vendure-io/design/no-hand-drawn-timeline-marker',
      '@vendure-io/design/prefer-inline',
      '@vendure-io/design/prefer-inset',
      '@vendure-io/design/prefer-stack',
    ]);
    const errors = Object.values(configured).filter((severity) => severity === 'error');
    expect(errors).toHaveLength(rules.length - warnings.length);
  });
});
