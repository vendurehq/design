import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import cases from './cases.json';

const fixtureRoot = join(tmpdir(), `vendure-design-lint-${process.pid}`);
const pluginPath = (rule: string, severity: 'error' | 'warn' = 'error') =>
  join(import.meta.dir, '..', 'biome', `${rule}${severity === 'warn' ? '-warn' : ''}.grit`);

const messages = {
  'no-raw-colors': /Use a semantic Vendure color slot/g,
  'no-raw-font-sizes': /Use a type role or a scale step/g,
  'no-raw-radius': /Use a radius step/g,
  'no-raw-shadow': /Use shadow-overlay, shadow-control, shadow-scrolled or shadow-none/g,
  'no-raw-spacing': /Use a spacing step/g,
  'no-raw-font': /Use a type role, or a font family/g,
  'no-hand-built-description-list': /Use DescriptionList, DescriptionItem/g,
  'no-hand-drawn-timeline-marker': /Hand-drawn status marker/g,
  'no-hand-drawn-spinner-or-kbd': /Use Spinner from|Use Kbd or KbdGroup/g,
  'no-hand-rounded-avatar': /Do not round an avatar by hand/g,
  'no-command-in-popover': /Use Combobox from/g,
  'no-native-title': /Use Tooltip from|Button passes title/g,
  'no-dialog-width-class': /Set the width with the size prop/g,
  'no-native-select': /Do not use a native select/g,
  'no-native-datalist': /Do not use a native datalist/g,
  'no-native-date-input': /Do not use a (?:native date|native datetime-local|raw time) input/g,
  'no-native-checkbox': /Do not use a native checkbox/g,
  'no-native-radio': /Do not use a native radio input/g,
  'no-native-range': /Do not use a native range input/g,
  'no-native-disclosure': /Do not use native details and summary/g,
  'no-native-dialog': /Do not use a native dialog/g,
  'no-native-progress': /Do not use a native progress element/g,
  'prefer-inline': /Use <Inline/g,
  'prefer-stack': /Use <Stack/g,
  'prefer-inset': /Use <Inset/g,
} as const;

beforeAll(async () => {
  await mkdir(fixtureRoot, { recursive: true });
});

afterAll(async () => {
  await rm(fixtureRoot, { recursive: true, force: true });
});

let fixtureCount = 0;

async function lint(code: string, plugin: string) {
  // One directory per call, so concurrent tests never share a fixture.
  const dir = join(fixtureRoot, String(fixtureCount++));
  await mkdir(dir, { recursive: true });
  const fixturePath = join(dir, 'fixture.tsx');
  const configPath = join(dir, 'biome.json');
  await Bun.write(fixturePath, code);
  await Bun.write(
    configPath,
    JSON.stringify({
      plugins: [plugin],
      linter: { enabled: true, rules: { recommended: false } },
    }),
  );

  const proc = Bun.spawn(['bunx', 'biome', 'lint', '--config-path', configPath, fixturePath], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [exitCode, stdout, stderr] = await Promise.all([
    proc.exited,
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { exitCode, output: `${stdout}\n${stderr}` };
}

for (const rule of Object.keys(messages) as (keyof typeof messages)[]) {
  const message = messages[rule];

  describe(`Biome ${rule}`, () => {
    for (const code of cases[rule].valid) {
      test(`accepts ${code}`, async () => {
        const result = await lint(code, pluginPath(rule));
        expect(result.exitCode, result.output).toBe(0);
      });
    }

    for (const code of cases[rule].invalid) {
      test(`rejects ${code}`, async () => {
        const result = await lint(code, pluginPath(rule));
        expect(result.exitCode, result.output).not.toBe(0);
        expect(result.output.match(message)).toHaveLength(1);
      });
    }

    test('loads the plugin and reports through it (guards against silent load failure)', async () => {
      const code = cases[rule].invalid[0] ?? '';
      const result = await lint(code, pluginPath(rule));
      expect(result.exitCode, result.output).not.toBe(0);
      expect(result.output.match(message)?.length).toBe(1);
    });

    test('offers a warning-level variant for gradual adoption', async () => {
      const code = cases[rule].invalid[0] ?? '';
      const result = await lint(code, pluginPath(rule, 'warn'));
      expect(result.exitCode, result.output).toBe(0);
      expect(result.output.match(message)).toHaveLength(1);
    });

    test('keeps the error and warning variants behaviorally identical', async () => {
      const [errorPlugin, warningPlugin] = await Promise.all([
        readFile(pluginPath(rule), 'utf8'),
        readFile(pluginPath(rule, 'warn'), 'utf8'),
      ]);
      expect(warningPlugin.replaceAll('severity="warn"', 'severity="error"')).toBe(errorPlugin);
    });
  });
}
