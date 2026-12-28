/**
 * Keep the Nx task cache of a pull request between its CI runs.
 *
 * `save <dir>` copies into <dir> the cache entries of the cached tasks that the
 * last Nx command ran with success (`.nx/cache/run.json`), and a copy of the Nx
 * task database that holds only those entries. GitHub Actions stores <dir>.
 * `restore <dir>` puts the entries and the database back before Nx runs. If
 * <dir> is missing, incomplete or from another Nx version, it restores nothing
 * and Nx runs all tasks.
 *
 * Nx names the database after the machine ID, which changes on each runner.
 * NX_DB_NAME sets one name for all runners. See docs/task-runner.md.
 */
import { Database } from 'bun:sqlite';
import {
  appendFileSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

/**
 * The cached targets of nx.json that CI may store. Their result depends only on
 * the inputs that Nx hashes. A new cached target is not stored until it is added
 * here, after a check that the same is true for it.
 */
export const SAFE_TARGETS = new Set([
  'build',
  'lint',
  'check-types',
  'check-types:src',
  'check-types:stories',
  'test',
]);

const ROOT = path.join(import.meta.dirname, '..');

export interface Paths {
  cache: string;
  data: string;
  dbName: string;
  nxVersion: string;
}

interface Manifest {
  nxVersion: string;
  dbFile: string;
  hashes: string[];
}

interface RunTask {
  target: string;
  hash: string;
  status: number;
}

export function paths(): Paths {
  const dbName = process.env.NX_DB_NAME;
  if (!dbName) throw new Error('NX_DB_NAME is not set');
  const nx = path.join(ROOT, 'node_modules', 'nx', 'package.json');
  return {
    cache: path.resolve(ROOT, process.env.NX_CACHE_DIRECTORY ?? '.nx/cache'),
    data: path.resolve(ROOT, process.env.NX_WORKSPACE_DATA_DIRECTORY ?? '.nx/workspace-data'),
    dbName,
    nxVersion: JSON.parse(readFileSync(nx, 'utf8')).version,
  };
}

/** The hashes of the tasks in run.json that a later run can take from the cache. */
export function keptHashes(tasks: RunTask[]): string[] {
  const hashes = tasks
    .filter((task) => task.status === 0 && SAFE_TARGETS.has(task.target))
    .map((task) => task.hash);
  return [...new Set(hashes)].sort();
}

/** Nx task hashes are decimal numbers. They name the folders of the cache. */
const HASH = /^\d+$/;

/** The name of the database file of NX_DB_NAME: `<name>-v<schema>.db`. */
const dbPattern = (dbName: string) => new RegExp(`^${dbName.replace(/\W/g, '\\$&')}-v\\d+\\.db$`);

const isDirectory = (file: string) => lstatSync(file, { throwIfNoEntry: false })?.isDirectory();
const isFile = (file: string) => lstatSync(file, { throwIfNoEntry: false })?.isFile();
const sameList = (a: unknown[], b: unknown[]) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/** The database file of NX_DB_NAME in the Nx workspace data folder. */
function dbFile(p: Paths): string {
  const pattern = dbPattern(p.dbName);
  const files = readdirSync(p.data).filter((file) => pattern.test(file));
  if (files.length !== 1) throw new Error(`expected one ${p.dbName} database, found ${files}`);
  return files[0];
}

const readManifest = (dir: string): Manifest =>
  JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));

/**
 * Write the entries of the last run to <dir>. Returns the number of entries, and
 * `changed: false` when there is nothing new to store: no entry, or the same
 * entries that <dir> already holds.
 */
export function save(dir: string, p: Paths): { changed: boolean; count: number } {
  const run = JSON.parse(readFileSync(path.join(p.cache, 'run.json'), 'utf8'));
  const source = new Database(path.join(p.data, dbFile(p)), { readonly: true });
  const stored = new Set(
    source
      .query<{ hash: string }, []>('SELECT hash FROM cache_outputs WHERE code = 0')
      .all()
      .map((row) => row.hash),
  );
  const hashes = keptHashes(run.tasks).filter(
    (hash) => stored.has(hash) && existsSync(path.join(p.cache, hash)),
  );

  const unchanged =
    existsSync(path.join(dir, 'manifest.json')) &&
    readManifest(dir).nxVersion === p.nxVersion &&
    readManifest(dir).hashes.join() === hashes.join();
  if (hashes.length === 0 || unchanged) {
    source.close();
    return { changed: false, count: hashes.length };
  }

  rmSync(dir, { recursive: true, force: true });
  mkdirSync(path.join(dir, 'cache', 'terminalOutputs'), { recursive: true });
  const file = dbFile(p);
  source.run(`VACUUM INTO '${path.join(dir, file).replaceAll("'", "''")}'`);
  source.close();

  // Keep the cache index and the task details that it refers to. Drop the run
  // history, the running tasks and the plugin data of this runner.
  const db = new Database(path.join(dir, file));
  db.run('CREATE TEMP TABLE kept (hash TEXT PRIMARY KEY)');
  const insert = db.prepare('INSERT INTO kept VALUES (?)');
  for (const hash of hashes) insert.run(hash);
  for (const table of [
    'task_history',
    'running_tasks',
    'running_task_readiness',
    'task_invocations',
    'nx_plugin_capabilities',
  ]) {
    db.run(`DELETE FROM ${table}`);
  }
  db.run('DELETE FROM cache_outputs WHERE hash NOT IN (SELECT hash FROM kept)');
  db.run('DELETE FROM task_details WHERE hash NOT IN (SELECT hash FROM kept)');
  db.run('DROP TABLE kept');
  db.run('VACUUM');
  db.close();

  for (const hash of hashes) {
    cpSync(path.join(p.cache, hash), path.join(dir, 'cache', hash), { recursive: true });
    cpSync(
      path.join(p.cache, 'terminalOutputs', hash),
      path.join(dir, 'cache', 'terminalOutputs', hash),
    );
  }
  const manifest: Manifest = { nxVersion: p.nxVersion, dbFile: file, hashes };
  writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return { changed: true, count: hashes.length };
}

/**
 * Why Nx cannot use <dir>, or null when it can. <dir> must hold exactly the
 * manifest, the database and one folder and one terminal output for each hash of
 * the manifest. The hashes become paths, so each one must be a decimal number.
 */
export function check(dir: string, p: Paths): string | null {
  const manifestPath = path.join(dir, 'manifest.json');
  if (!existsSync(manifestPath)) return 'no stored cache';
  let manifest: Partial<Manifest>;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) ?? {};
  } catch {
    return 'the manifest is not JSON';
  }
  const { nxVersion, dbFile: file, hashes } = manifest;
  if (typeof nxVersion !== 'string' || typeof file !== 'string' || !Array.isArray(hashes)) {
    return 'the manifest is malformed';
  }
  if (nxVersion !== p.nxVersion) return `stored by Nx ${nxVersion}, this is Nx ${p.nxVersion}`;
  if (!dbPattern(p.dbName).test(file)) return `${file} is not a ${p.dbName} database`;
  if (!hashes.every((hash) => typeof hash === 'string' && HASH.test(hash))) {
    return 'the manifest holds a hash that is not a decimal number';
  }
  if (new Set(hashes).size !== hashes.length) return 'the manifest lists a hash twice';
  if (!sameList(readdirSync(dir), ['manifest.json', file, 'cache'])) {
    return 'the stored cache holds other files';
  }
  if (!isFile(path.join(dir, file))) return `${file} is not a file`;

  const db = new Database(path.join(dir, file), { readonly: true });
  try {
    const integrity = db.query<{ integrity_check: string }, []>('PRAGMA integrity_check').get();
    if (integrity?.integrity_check !== 'ok') return 'the database is damaged';
    const indexed = db
      .query<{ hash: string }, []>('SELECT hash FROM cache_outputs')
      .all()
      .map((row) => row.hash);
    if (!sameList(indexed, hashes)) return 'the database and the manifest list other entries';
  } catch (error) {
    return `the database cannot be read: ${error}`;
  } finally {
    db.close();
  }

  const cache = path.join(dir, 'cache');
  const outputs = path.join(cache, 'terminalOutputs');
  if (!isDirectory(cache) || !isDirectory(outputs)) return 'a cache folder is missing';
  if (!sameList(readdirSync(cache), [...hashes, 'terminalOutputs'])) {
    return 'the entries and the manifest differ';
  }
  if (!sameList(readdirSync(outputs), hashes))
    return 'the terminal outputs and the manifest differ';
  for (const hash of hashes) {
    if (!isDirectory(path.join(cache, hash))) return `the entry ${hash} is not a folder`;
    if (!isFile(path.join(outputs, hash))) return `the terminal output of ${hash} is not a file`;
  }
  return null;
}

/**
 * Put the entries of <dir> into the Nx cache. Returns the reason when it puts
 * nothing back. Then it also deletes <dir>, so that the next save writes a
 * complete copy.
 */
export function restore(dir: string, p: Paths): string | null {
  let reason: string | null;
  try {
    reason = check(dir, p);
  } catch (error) {
    reason = `the stored cache cannot be read: ${error}`;
  }
  if (reason) {
    rmSync(dir, { recursive: true, force: true });
    return reason;
  }
  const { dbFile: file, hashes } = readManifest(dir);
  mkdirSync(path.join(p.cache, 'terminalOutputs'), { recursive: true });
  mkdirSync(p.data, { recursive: true });
  for (const suffix of ['', '-wal', '-shm'])
    rmSync(path.join(p.data, file + suffix), { force: true });
  cpSync(path.join(dir, file), path.join(p.data, file));
  for (const hash of hashes) {
    cpSync(path.join(dir, 'cache', hash), path.join(p.cache, hash), { recursive: true });
    cpSync(
      path.join(dir, 'cache', 'terminalOutputs', hash),
      path.join(p.cache, 'terminalOutputs', hash),
    );
  }
  return null;
}

if (import.meta.main) {
  const [command, dir] = process.argv.slice(2);
  if (!dir || (command !== 'save' && command !== 'restore')) {
    console.error('Usage: bun scripts/nx-ci-cache.ts save|restore <dir>');
    process.exit(2);
  }
  const p = paths();
  if (command === 'restore') {
    let reason: string | null;
    try {
      reason = restore(dir, p);
    } catch (error) {
      // A partial copy is not safe for Nx: start from an empty cache.
      rmSync(p.cache, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
      for (const file of existsSync(p.data) ? readdirSync(p.data) : []) {
        if (file.startsWith(`${p.dbName}-v`)) rmSync(path.join(p.data, file), { force: true });
      }
      reason = `restore failed: ${error}`;
    }
    console.log(
      reason
        ? `Nx cache: nothing restored (${reason}). Nx runs all selected tasks.`
        : `Nx cache: restored ${readManifest(dir).hashes.length} entries.`,
    );
  } else {
    const { changed, count } = save(dir, p);
    console.log(`Nx cache: ${count} entries, ${changed ? 'to store' : 'nothing new to store'}.`);
    if (process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
  }
}
