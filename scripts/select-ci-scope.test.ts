import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Change } from './select-a11y-stories';
import { selectScope } from './select-ci-scope';

const roots = ['packages/design-lint', 'packages/design-tokens', 'packages/ui', 'apps/storybook'];
const modified = (...paths: string[]): Change[] => paths.map((path) => ({ status: 'M', path }));

describe('affected', () => {
  test.each([
    ['component', 'packages/ui/src/components/atoms/button.tsx'],
    ['story', 'packages/ui/stories/button.stories.tsx'],
    ['design token', 'packages/design-tokens/src/tokens/colors.ts'],
    ['lockfile', 'bun.lock'],
    ['TypeScript base config', 'tsconfig.base.json'],
    ['Biome config', 'biome.json'],
    ['documentation', 'docs/testing.md'],
    ['skill', 'skills/vendure-ui/SKILL.md'],
    ['other workflow', '.github/workflows/release-ui.yml'],
  ])('%s', (_, path) => {
    expect(selectScope(modified(path), roots).mode).toBe('affected');
  });

  test('a rename inside a project', () => {
    const changes = [
      { status: 'D', path: 'packages/ui/src/lib/old.ts' },
      { status: 'A', path: 'packages/ui/src/lib/new.ts' },
    ];
    expect(selectScope(changes, roots).mode).toBe('affected');
  });
});

describe('full run', () => {
  test.each([
    ['root manifest', 'package.json'],
    ['Nx config', 'nx.json'],
    ['the CI workflow', '.github/workflows/ci.yml'],
    ['this selector', 'scripts/select-ci-scope.ts'],
    ['the story selector', 'scripts/select-a11y-stories.ts'],
    ['Git ignore rules', '.gitignore'],
    ['root TypeScript config', 'tsconfig.json'],
    ['unknown path', 'some/new/place.ts'],
  ])('%s', (_, path) => {
    expect(selectScope(modified('docs/testing.md', path), roots).mode).toBe('full');
  });

  test('a file moved out of a project', () => {
    const changes = [
      { status: 'D', path: 'packages/ui/src/lib/util.ts' },
      { status: 'A', path: 'tools/util.ts' },
    ];
    expect(selectScope(changes, roots).mode).toBe('full');
  });

  test('an empty diff', () => {
    expect(selectScope([], roots).mode).toBe('full');
  });

  test('no projects', () => {
    expect(selectScope(modified('packages/ui/src/a.ts'), []).mode).toBe('full');
  });

  test('a path that only starts like a project root', () => {
    expect(selectScope(modified('packages/ui-next/src/a.ts'), roots).mode).toBe('full');
  });
});

// These run Nx on this workspace. They fail when nx.json or a project config
// stops selecting a task that reads the changed file.
describe('Nx selects the tasks that read a file', () => {
  const targets = ['lint', 'check-types', 'build', 'test', 'pack:check'];

  function affected(file: string): string[] {
    const dir = mkdtempSync(path.join(tmpdir(), 'nx-affected-'));
    try {
      const out = path.join(dir, 'graph.json');
      const result = Bun.spawnSync(
        ['bunx', 'nx', 'affected', '-t', ...targets, `--files=${file}`, `--graph=${out}`],
        { env: { ...process.env, NX_DAEMON: 'false' } },
      );
      expect(result.exitCode).toBe(0);
      const tasks = Object.keys(JSON.parse(readFileSync(out, 'utf8')).tasks.tasks);
      return tasks.map((id) => id.replace('@vendure-io/', '')).sort();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const ui = ['ui:lint', 'ui:test', 'ui:pack:check'];
  const allLint = ['design-lint:lint', 'design-tokens:lint', 'storybook:lint', 'ui:lint'];

  test.each([
    [
      'a component checks both ui programs and builds Storybook',
      'packages/ui/src/components/atoms/button.tsx',
      [...ui, 'ui:check-types:src', 'ui:check-types:stories', 'storybook:build'],
      [],
    ],
    [
      'a story skips the ui src program and lints the stories',
      'packages/ui/stories/button.stories.tsx',
      [...ui, 'ui:check-types:stories', 'storybook:lint', 'storybook:build'],
      ['ui:check-types:src'],
    ],
    [
      'a unit test does not build Storybook',
      'packages/ui/src/lib/date-value.test.ts',
      [...ui, 'ui:check-types:src'],
      ['storybook:build'],
    ],
    [
      'a design token reaches its dependents',
      'packages/design-tokens/src/tokens/colors.ts',
      ['design-tokens:build', 'design-tokens:test', 'ui:check-types:src', 'storybook:build'],
      [],
    ],
    [
      'a Grit rule reaches every lint',
      'packages/design-lint/biome/no-raw-colors.grit',
      [...allLint, 'design-lint:test'],
      ['storybook:build'],
    ],
    ['the Biome config reaches every lint', 'biome.json', allLint, ['ui:test']],
    [
      'the lockfile reaches every task',
      'bun.lock',
      [...allLint, 'design-lint:test', 'ui:check-types:src', 'storybook:build', 'ui:pack:check'],
      [],
    ],
    [
      'the TypeScript base config reaches every task',
      'tsconfig.base.json',
      ['design-tokens:check-types', 'ui:check-types:src', 'storybook:check-types'],
      [],
    ],
    ['documentation selects no task', 'docs/testing.md', [], ['ui:lint']],
  ])(
    '%s',
    (_, file, includes, excludes) => {
      const tasks = affected(file);
      expect(tasks).toEqual(expect.arrayContaining(includes));
      for (const task of excludes) expect(tasks).not.toContain(task);
      if (includes.length === 0) expect(tasks).toEqual([]);
    },
    30_000,
  );
});
