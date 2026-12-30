import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Paths, restore, SAFE_TARGETS, save } from './nx-ci-cache';

const ROOT = path.join(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8');
const short = (id: string) => id.replace('@vendure-io/', '');

const LINT = ['design-lint:lint', 'design-tokens:lint', 'storybook:lint', 'ui:lint'];
// design-lint has its own Biome dependency, so its lint also reads bun.lock.
const NO_LOCKFILE = LINT.filter((task) => task !== 'design-lint:lint');

// Nx reads the packages from bun.lock, so the tests edit the text and install nothing.
const replace = (from: string | RegExp, to: string) => (text: string) => {
  const result = text.replace(from, to);
  if (result === text) throw new Error(`${from} is not in the file`);
  return result;
};
const newIntegrity = (name: string) =>
  replace(new RegExp(`(\\n    "${name}": \\[.*"sha512-)[^"]+`), '$1changed');

// These tests start Nx many times. Their result depends on Nx and on the Nx config,
// so CI skips them for a pull request whose scope is `affected`: a change to
// nx.json or to the Nx version selects the full run. See select-ci-scope.ts.
const skip = process.env.NX_SCOPE === 'affected';

// A later CI run of the same pull request with another commit: a copy of this
// workspace, and a cache that nx-ci-cache.ts restored from the first run.
describe.skipIf(skip)('lint takes its result from a restored cache', () => {
  let dir: string;
  let stage: string;
  let files: string[];

  const runner = (name: string): Paths => ({
    cache: path.join(dir, name, 'cache'),
    data: path.join(dir, name, 'data'),
    dbName: 'ci-test',
    nxVersion: JSON.parse(read('node_modules/nx/package.json')).version,
  });

  /** Runs every lint. Returns the tasks that came from the cache. */
  async function lint(workspace: string, p: Paths): Promise<string[]> {
    const run = Bun.spawn(['bunx', 'nx', 'run-many', '-t', 'lint'], {
      cwd: workspace,
      env: {
        ...process.env,
        CI: 'true',
        NX_DAEMON: 'false',
        NX_DB_NAME: p.dbName,
        NX_CACHE_DIRECTORY: p.cache,
        NX_WORKSPACE_DATA_DIRECTORY: p.data,
      },
      stdout: 'ignore',
      stderr: 'ignore',
    });
    await run.exited;
    const { tasks } = JSON.parse(readFileSync(path.join(p.cache, 'run.json'), 'utf8'));
    expect(tasks.map((task: { taskId: string }) => short(task.taskId)).sort()).toEqual(LINT);
    return tasks
      .filter((task: { cacheStatus: string }) => task.cacheStatus === 'local-cache-hit')
      .map((task: { taskId: string }) => short(task.taskId))
      .sort();
  }

  function copyWorkspace(name: string): string {
    const workspace = path.join(dir, name, 'workspace');
    for (const file of files) {
      mkdirSync(path.dirname(path.join(workspace, file)), { recursive: true });
      cpSync(path.join(ROOT, file), path.join(workspace, file));
    }
    for (const project of ['.', 'apps/storybook', 'packages/design-lint', 'packages/design-tokens'])
      symlinkSync(
        path.join(ROOT, project, 'node_modules'),
        path.join(workspace, project, 'node_modules'),
      );
    return workspace;
  }

  beforeAll(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'nx-lint-inputs-'));
    stage = path.join(dir, 'stage');
    files = Bun.spawnSync(['git', 'ls-files', '-co', '--exclude-standard'], { cwd: ROOT })
      .stdout.toString()
      .trim()
      .split('\n')
      .filter((file) => existsSync(path.join(ROOT, file)));
    const first = runner('first');
    expect(await lint(copyWorkspace('first'), first)).toEqual([]);
    expect(save(stage, first)).toEqual({ changed: true, count: LINT.length });
  }, 120_000);

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const nestedBiome = (lock: string) => {
    const entry = lock.match(/\n {4}"@biomejs\/biome": \[.*/)?.[0] ?? '';
    return replace(
      entry,
      entry +
        entry
          .replace('"@biomejs/biome": [', '"@vendure-io/design-lint/@biomejs/biome": [')
          .replace(/biome@[\d.]+/, 'biome@2.0.0'),
    )(lock);
  };
  const newDependency = replace('"devDependencies": {', '"devDependencies": {\n    "next": "*",');

  test.concurrent.each<[string, string, (text: string) => string, string[]]>([
    ['an unrelated package', 'bun.lock', newIntegrity('is-number'), NO_LOCKFILE],
    ['Biome', 'bun.lock', newIntegrity('@biomejs/biome'), []],
    ['a Biome binary', 'bun.lock', newIntegrity('@biomejs/cli-linux-x64'), []],
    ['a second Biome for design-lint', 'bun.lock', nestedBiome, NO_LOCKFILE],
    ['the root manifest', 'package.json', newDependency, []],
    [
      'the ui manifest',
      'packages/ui/package.json',
      newDependency,
      ['design-lint:lint', 'design-tokens:lint'],
    ],
    [
      'a ui source file',
      'packages/ui/src/lib/utils.ts',
      (text) => `${text}// changed\n`,
      ['design-lint:lint', 'design-tokens:lint', 'storybook:lint'],
    ],
  ])(
    'after a change to %s',
    async (_, file, edit, reused) => {
      const name = `next-${Math.random()}`;
      const workspace = copyWorkspace(name);
      writeFileSync(path.join(workspace, file), edit(read(file)));
      const copy = path.join(dir, name, 'stage');
      cpSync(stage, copy, { recursive: true });
      const next = runner(name);
      expect(restore(copy, next)).toBeNull();
      expect(await lint(workspace, next)).toEqual(reused);
    },
    60_000,
  );
});

// Nx 24 does not follow the dependencies of a package in externalDependencies for
// Bun, so nx.json lists the platform packages of Biome too.
test('the biome input lists each Biome package of bun.lock', () => {
  const { externalDependencies } = JSON.parse(read('nx.json')).namedInputs.biome.at(-1);
  const locked = [...read('bun.lock').matchAll(/^ {4}"(@biomejs\/[^"]+)": \[/gm)].map((m) => m[1]);
  expect(externalDependencies).toEqual(locked);
});

test.skipIf(skip)(
  'each other stored task reads bun.lock',
  async () => {
    const nx = async (...args: string[]) => {
      const run = Bun.spawn(['bunx', 'nx', 'show', ...args], {
        cwd: ROOT,
        env: { ...process.env, NX_DAEMON: 'false' },
        stderr: 'ignore',
      });
      return { output: await new Response(run.stdout).text(), exitCode: await run.exited };
    };
    const withoutLockfile = async (project: string) => {
      const { output } = await nx('project', `@vendure-io/${project}`, '--json');
      const targets = Object.keys(JSON.parse(output).targets).filter((t) => SAFE_TARGETS.has(t));
      expect(targets.length).toBeGreaterThan(1);
      const found: string[] = [];
      for (const target of targets) {
        const task = `${project}:${target}`;
        const inputs = await nx('target', 'inputs', `@vendure-io/${task}`, '--json');
        expect(inputs.exitCode).toBe(0);
        if (!JSON.parse(inputs.output).files.includes('bun.lock')) found.push(task);
      }
      return found;
    };
    const projects = ['design-lint', 'design-tokens', 'storybook', 'ui'];
    expect((await Promise.all(projects.map(withoutLockfile))).flat()).toEqual(NO_LOCKFILE);
  },
  120_000,
);
