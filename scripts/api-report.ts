/**
 * API reports for the published packages.
 *
 *   bun scripts/api-report.ts           write packages/<name>/api-report.md
 *   bun scripts/api-report.ts --check   fail when a report differs from the code
 *
 * A report lists every import path in the package's `exports` and, for each
 * TypeScript or JavaScript entry, its declarations as `tsc` emits them
 * (comments removed), followed by every package module those declarations
 * import types from. A CSS entry lists the custom properties, utilities,
 * variants and keyframes it defines. Any change to the public API changes the
 * report, so the change shows in review.
 *
 * The packages ship raw source (`ui`) or build from source (`design-tokens`),
 * so the report reads the source and needs no build. An export into `dist/`
 * maps to the matching file in `src/`.
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
// The sync API reads a Node-internal pipe handle that Bun does not have.
import { API, type CompilerOptions, formatDiagnostics } from 'typescript/async';

const root = resolve(import.meta.dir, '..');
const packages = ['ui', 'design-tokens', 'design-lint'];
const reportName = 'api-report.md';

type ExportTarget = string | null | { [condition: string]: ExportTarget };

export type Entry = { subpath: string; file: string };

/** Picks the file a conditional export resolves to for a type checker. */
function pickTarget(target: ExportTarget): string | null {
  if (target === null || typeof target === 'string') return target;
  for (const condition of ['types', 'import', 'default']) {
    if (condition in target) return pickTarget(target[condition] ?? null);
  }
  return null;
}

/** Files under `dir`, as `./`-prefixed paths relative to `packageDir`. */
function listFiles(packageDir: string, dir: string): string[] {
  const abs = join(packageDir, dir);
  if (!existsSync(abs)) return [];
  const out: string[] = [];
  for (const name of readdirSync(abs)) {
    const rel = `${dir}/${name}`;
    if (statSync(join(packageDir, rel)).isDirectory()) out.push(...listFiles(packageDir, rel));
    else out.push(rel);
  }
  return out;
}

/** Files the package leaves out of its tarball, and story files. */
const notPublished = /\.test\.[jt]sx?$|\.stories\.[jt]sx?$|\/test\//;

/** The part of a subpath that `*` stands for in `key`, or null when `key` does not match. */
function matchPattern(key: string, subpath: string): string | null {
  const [prefix, suffix] = key.split('*') as [string, string];
  if (subpath.length < key.length) return null;
  if (!subpath.startsWith(prefix) || !subpath.endsWith(suffix)) return null;
  return subpath.slice(prefix.length, subpath.length - suffix.length);
}

/**
 * The file an import path resolves to, the way Node picks it: an exact key wins,
 * then the pattern with the longest part before `*` (the longer key on a tie).
 * Null when the winning key hides the path.
 */
function resolveSubpath(
  exportsMap: Record<string, ExportTarget>,
  subpath: string,
): string | null {
  if (Object.hasOwn(exportsMap, subpath)) return pickTarget(exportsMap[subpath] ?? null);
  const [key] = Object.keys(exportsMap)
    .filter((k) => k.includes('*') && matchPattern(k, subpath) !== null)
    .sort((a, b) => b.indexOf('*') - a.indexOf('*') || b.length - a.length);
  if (!key) return null;
  const match = matchPattern(key, subpath) as string;
  return pickTarget(exportsMap[key] ?? null)?.replaceAll('*', match) ?? null;
}

/**
 * Expands a package's `exports` into one entry per import path a consumer can
 * import. `*` matches any string, slashes included.
 */
export function expandExports(
  exportsMap: Record<string, ExportTarget>,
  files: (dir: string) => string[],
): Entry[] {
  const subpaths = new Set<string>();
  const published = new Set<string>();
  for (const [key, value] of Object.entries(exportsMap)) {
    if (!key.includes('*')) {
      subpaths.add(key);
      continue;
    }
    const target = pickTarget(value);
    if (target === null) continue;
    const prefix = target.slice(0, target.indexOf('*'));
    for (const file of files(dirname(`${prefix}x`))) {
      const match = matchPattern(target, file);
      if (match === null || notPublished.test(file)) continue;
      published.add(file);
      subpaths.add(key.replace('*', match));
    }
  }
  const entries: Entry[] = [];
  for (const subpath of subpaths) {
    const file = resolveSubpath(exportsMap, subpath);
    // A pattern can send a path to a file that does not exist.
    if (file === null) continue;
    if (!Object.hasOwn(exportsMap, subpath) && !published.has(file)) continue;
    entries.push({ subpath, file });
  }
  return entries.sort((a, b) => a.subpath.localeCompare(b.subpath));
}

/** `./dist/tokens/index.d.ts` → `./src/tokens/index.ts` when that exists. */
function sourceFor(packageDir: string, file: string): string {
  if (!file.startsWith('./dist/')) return file;
  const stem = file.replace(/^\.\/dist\//, './src/').replace(/(\.d)?\.[cm]?[jt]s$/, '');
  for (const ext of ['.ts', '.tsx']) {
    if (existsSync(join(packageDir, stem + ext))) return stem + ext;
  }
  return file;
}

async function compilerOptions(api: API, packageDir: string): Promise<CompilerOptions> {
  const configPath = join(packageDir, 'tsconfig.json');
  const parsed = existsSync(configPath)
    ? await api.parseConfigFile(configPath)
    : await api.parseJsonConfigFileContent(
        {
          compilerOptions: JSON.parse(readFileSync(join(root, 'tsconfig.base.json'), 'utf8'))
            .compilerOptions,
        },
        { configDirectory: root },
      );
  if (parsed.errors.length > 0) throw new Error(formatDiagnostics(parsed.errors, api));
  const base = parsed.options;
  return {
    ...base,
    allowJs: true,
    checkJs: false,
    noEmit: false,
    declaration: true,
    emitDeclarationOnly: true,
    declarationMap: false,
    sourceMap: false,
    removeComments: true,
    rootDir: packageDir,
    outDir: join(packageDir, '.api-report-out'),
  };
}

const fence = (lang: string, body: string) => `\`\`\`${lang}\n${body.trimEnd()}\n\`\`\``;

function cssSurface(text: string): string {
  const names = new Set<string>();
  for (const m of text.matchAll(/(?:^|[\s{;])(--[\w-]+)\s*:/g)) names.add(m[1] as string);
  for (const m of text.matchAll(/@(utility|custom-variant|keyframes)\s+([\w-]+)/g)) {
    names.add(`@${m[1]} ${m[2]}`);
  }
  return [...names].sort().join('\n');
}

/** Builds the report of one package. Throws when the declarations do not emit. */
export async function buildReport(name: string): Promise<string> {
  const packageDir = join(root, 'packages', name);
  const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  const entries = expandExports(manifest.exports, (dir) => listFiles(packageDir, dir));

  const out: string[] = [
    `# API report: ${manifest.name}`,
    '',
    '<!-- Generated by `bun run api:update`. Do not edit. CI fails when the public API differs from this file. -->',
    '',
    '## Import paths',
    '',
    ...entries.map((e) => `- \`${manifest.name}${e.subpath.slice(1)}\` → \`${e.file}\``),
  ];

  const codeEntries = entries
    .map((e) => ({ ...e, source: sourceFor(packageDir, e.file) }))
    .filter((e) => /\.[cm]?[jt]sx?$/.test(e.source) && !e.source.endsWith('.d.ts'));
  const declarations = new Map<string, string>();
  const internal = new Set<string>();
  const api = new API({ cwd: root });
  try {
    const options = await compilerOptions(api, packageDir);
    const program = await api.createProgram(
      codeEntries.map((e) => join(packageDir, e.source)),
      options,
    );
    const resolver = await api.createModuleResolver(options);

    const emit = async (fileName: string): Promise<string> => {
      const cached = declarations.get(fileName);
      if (cached !== undefined) return cached;
      const sourceFile = await program.getSourceFile(fileName);
      if (!sourceFile) throw new Error(`${name}: cannot read ${fileName}`);
      const diagnostics = await program.getDeclarationDiagnostics(fileName);
      if (diagnostics.length > 0) throw new Error(formatDiagnostics(diagnostics, program));
      const output = await program.getDeclarationEmit([fileName]);
      const text = [...output.outputFiles.values()][0]?.text ?? '';
      declarations.set(fileName, text);
      return text;
    };

    // The declarations of each entry, then every package module they import
    // types from, so a change behind a re-export or a shared type shows too.
    const entryFiles = new Set(codeEntries.map((e) => join(packageDir, e.source)));
    const queue = [...entryFiles];
    while (queue.length > 0) {
      const fileName = queue.shift() as string;
      const text = await emit(fileName);
      for (const m of text.matchAll(/(?:from|import\()\s*["']([^"']+)["']/g)) {
        const resolved = (await resolver.resolveModuleName(m[1] as string, dirname(fileName)))
          .resolvedModule?.resolvedFileName;
        if (!resolved) continue;
        const rel = relative(packageDir, resolved);
        if (rel.startsWith('..') || rel.includes('node_modules') || resolved.endsWith('.d.ts')) {
          continue;
        }
        if (entryFiles.has(resolved) || internal.has(resolved)) continue;
        internal.add(resolved);
        queue.push(resolved);
      }
    }
  } finally {
    await api.close();
  }

  for (const entry of codeEntries) {
    out.push(
      '',
      `## \`${manifest.name}${entry.subpath.slice(1)}\``,
      '',
      fence('ts', declarations.get(join(packageDir, entry.source)) || '// no declarations'),
    );
  }
  for (const fileName of [...internal].sort()) {
    out.push(
      '',
      `## Internal: \`${relative(packageDir, fileName)}\``,
      '',
      fence('ts', declarations.get(fileName) || '// no declarations'),
    );
  }
  for (const entry of entries.filter((e) => e.file.endsWith('.css'))) {
    out.push(
      '',
      `## \`${manifest.name}${entry.subpath.slice(1)}\``,
      '',
      fence('css', cssSurface(readFileSync(join(packageDir, entry.file), 'utf8'))),
    );
  }
  return `${out.join('\n')}\n`;
}

async function main() {
  const check = process.argv.includes('--check');
  // `ui` reads the token types from the built package; without them its types
  // turn into `any` and the report is wrong.
  if (!existsSync(join(root, 'packages/design-tokens/dist/tokens/index.d.ts'))) {
    console.error('Build @vendure-io/design-tokens first: `bun run build`.');
    process.exit(1);
  }
  let stale = 0;
  for (const name of packages) {
    const path = join(root, 'packages', name, reportName);
    const report = await buildReport(name);
    const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
    if (report === current) continue;
    if (!check) {
      writeFileSync(path, report);
      console.log(`Updated packages/${name}/${reportName}`);
      continue;
    }
    stale++;
    const tmp = join(root, 'packages', name, `.${reportName}.new`);
    writeFileSync(tmp, report);
    const diff = Bun.spawnSync(['diff', '-u', path, tmp]).stdout.toString();
    unlinkSync(tmp);
    console.error(diff.split('\n').slice(0, 80).join('\n'));
    console.error(
      `The public API of @vendure-io/${name} changed. Run \`bun run api:update\` and commit packages/${name}/${reportName}.`,
    );
  }
  if (stale > 0) process.exit(1);
  if (check) console.log('API reports are up to date.');
}

if (import.meta.main) await main();
