import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { keptHashes, type Paths, restore, save } from './nx-ci-cache';

const ROOT = path.join(import.meta.dirname, '..');
const TASK = '@vendure-io/design-lint:lint';

describe('keptHashes', () => {
  test('keeps successful tasks of safe targets once', () => {
    const tasks = [
      { target: 'build', hash: '2', status: 0 },
      { target: 'lint', hash: '1', status: 0 },
      { target: 'lint', hash: '1', status: 0 },
      { target: 'test', hash: '3', status: 1 },
      { target: 'pack:check', hash: '4', status: 0 },
    ];
    expect(keptHashes(tasks)).toEqual(['1', '2']);
  });
});

// Runs Nx on this workspace with a cache and a database in a temporary folder, as
// a new CI runner would.
describe('save and restore', () => {
  let dir: string;
  let stage: string;
  const runner = (name: string): Paths => ({
    cache: path.join(dir, name, 'cache'),
    data: path.join(dir, name, 'data'),
    dbName: 'ci-test',
    nxVersion: JSON.parse(readFileSync(path.join(ROOT, 'node_modules/nx/package.json'), 'utf8'))
      .version,
  });

  function nx(p: Paths): string {
    const result = Bun.spawnSync(['bunx', 'nx', 'run', TASK], {
      cwd: ROOT,
      env: {
        ...process.env,
        CI: 'true',
        NX_DAEMON: 'false',
        NX_DB_NAME: p.dbName,
        NX_CACHE_DIRECTORY: p.cache,
        NX_WORKSPACE_DATA_DIRECTORY: p.data,
      },
    });
    expect(result.exitCode).toBe(0);
    const run = JSON.parse(readFileSync(path.join(p.cache, 'run.json'), 'utf8'));
    return run.tasks[0].cacheStatus;
  }

  beforeAll(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'nx-ci-cache-'));
    stage = path.join(dir, 'stage');
    const cold = runner('cold');
    expect(nx(cold)).toBe('cache-miss');
    expect(save(stage, cold)).toEqual({ changed: true, count: 1 });
  }, 120_000);

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  test('a new runner takes the task from the restored cache', () => {
    const warm = runner('warm');
    expect(restore(stage, warm)).toBeNull();
    expect(nx(warm)).toBe('local-cache-hit');
    expect(save(stage, warm)).toEqual({ changed: false, count: 1 });
  }, 60_000);

  test.each([
    [
      'an entry is missing',
      (copy: string) => {
        const { hashes } = JSON.parse(readFileSync(path.join(copy, 'manifest.json'), 'utf8'));
        rmSync(path.join(copy, 'cache', hashes[0]), { recursive: true });
      },
    ],
    [
      'Nx has another version',
      (copy: string) => {
        const file = path.join(copy, 'manifest.json');
        const manifest = JSON.parse(readFileSync(file, 'utf8'));
        writeFileSync(file, JSON.stringify({ ...manifest, nxVersion: '0.0.0' }));
      },
    ],
    [
      'the database is damaged',
      (copy: string) => {
        const { dbFile } = JSON.parse(readFileSync(path.join(copy, 'manifest.json'), 'utf8'));
        writeFileSync(path.join(copy, dbFile), 'x');
      },
    ],
  ])('restores nothing when %s', (_, damage) => {
    const copy = path.join(dir, `stage-${Math.random()}`);
    cpSync(stage, copy, { recursive: true });
    damage(copy);
    const cold = runner(`cold-${Math.random()}`);
    expect(restore(copy, cold)).toBeString();
    expect(existsSync(cold.cache)).toBeFalse();
    expect(existsSync(copy)).toBeFalse();
  });
});
