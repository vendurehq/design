import { Database } from 'bun:sqlite';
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

  const manifestOf = (copy: string) =>
    JSON.parse(readFileSync(path.join(copy, 'manifest.json'), 'utf8'));
  const editManifest = (copy: string, edit: (manifest: Record<string, unknown>) => unknown) =>
    writeFileSync(path.join(copy, 'manifest.json'), JSON.stringify(edit(manifestOf(copy))));
  const hashOf = (copy: string): string => manifestOf(copy).hashes[0];

  test.each<[string, RegExp, (copy: string) => void]>([
    [
      'an entry is missing',
      /entries and the manifest differ/,
      (copy) => rmSync(path.join(copy, 'cache', hashOf(copy)), { recursive: true }),
    ],
    [
      'a terminal output is missing',
      /terminal outputs and the manifest differ/,
      (copy) => rmSync(path.join(copy, 'cache', 'terminalOutputs', hashOf(copy))),
    ],
    [
      'an entry is a file',
      /is not a folder/,
      (copy) => {
        const entry = path.join(copy, 'cache', hashOf(copy));
        rmSync(entry, { recursive: true });
        writeFileSync(entry, '');
      },
    ],
    [
      'an entry is a link',
      /is not a folder/,
      (copy) => {
        const entry = path.join(copy, 'cache', hashOf(copy));
        rmSync(entry, { recursive: true });
        symlinkSync(tmpdir(), entry);
      },
    ],
    [
      'a terminal output is a folder',
      /terminal output of \d+ is not a file/,
      (copy) => {
        const output = path.join(copy, 'cache', 'terminalOutputs', hashOf(copy));
        rmSync(output);
        mkdirSync(output);
      },
    ],
    [
      'the cache holds another folder',
      /entries and the manifest differ/,
      (copy) => mkdirSync(path.join(copy, 'cache', '123')),
    ],
    [
      'the stored cache holds another file',
      /holds other files/,
      (copy) => writeFileSync(path.join(copy, 'extra'), ''),
    ],
    [
      'the manifest is not JSON',
      /not JSON/,
      (copy) => writeFileSync(path.join(copy, 'manifest.json'), '{'),
    ],
    [
      'the manifest is null',
      /malformed/,
      (copy) => writeFileSync(path.join(copy, 'manifest.json'), 'null'),
    ],
    [
      'the hashes are not a list',
      /malformed/,
      (copy) => editManifest(copy, (manifest) => ({ ...manifest, hashes: hashOf(copy) })),
    ],
    [
      'a hash leaves the cache folder',
      /not a decimal number/,
      (copy) => editManifest(copy, (manifest) => ({ ...manifest, hashes: ['../../x'] })),
    ],
    [
      'a hash is not a string',
      /not a decimal number/,
      (copy) => editManifest(copy, (manifest) => ({ ...manifest, hashes: [Number(hashOf(copy))] })),
    ],
    [
      'a hash is listed twice',
      /lists a hash twice/,
      (copy) =>
        editManifest(copy, (manifest) => ({ ...manifest, hashes: [hashOf(copy), hashOf(copy)] })),
    ],
    [
      'the database is outside the stored cache',
      /is not a ci-test database/,
      (copy) =>
        editManifest(copy, (manifest) => ({ ...manifest, dbFile: `../${manifest.dbFile}` })),
    ],
    [
      'the database has another name',
      /is not a ci-test database/,
      (copy) => editManifest(copy, (manifest) => ({ ...manifest, dbFile: 'other-v6.db' })),
    ],
    [
      'Nx has another version',
      /stored by Nx 0\.0\.0/,
      (copy) => editManifest(copy, (manifest) => ({ ...manifest, nxVersion: '0.0.0' })),
    ],
    [
      'the database does not index an entry',
      /database and the manifest list other entries/,
      (copy) => {
        const db = new Database(path.join(copy, manifestOf(copy).dbFile));
        db.run('DELETE FROM cache_outputs');
        db.close();
      },
    ],
    [
      'the database is damaged',
      /database/,
      (copy) => writeFileSync(path.join(copy, manifestOf(copy).dbFile), 'x'),
    ],
  ])('restores nothing when %s', (_, reason, damage) => {
    const copy = path.join(dir, `stage-${Math.random()}`);
    cpSync(stage, copy, { recursive: true });
    damage(copy);
    const cold = runner(`cold-${Math.random()}`);
    expect(restore(copy, cold)).toMatch(reason);
    expect(existsSync(cold.cache)).toBeFalse();
    expect(existsSync(cold.data)).toBeFalse();
    expect(existsSync(copy)).toBeFalse();
  });
});
