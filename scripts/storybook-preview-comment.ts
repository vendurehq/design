/**
 * Writes the Storybook preview comment of a pull request to a file. The
 * deploy-preview workflow runs it after a successful deploy and posts the file.
 *
 * File names and story names come from the pull request. They are only ever
 * printed in a code span or as escaped link text.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';

const STORYBOOK_DIR = 'apps/storybook';
const COMPONENTS_DIR = 'packages/ui/src/components/';
const STORIES_DIR = 'packages/ui/stories/';
const MODULE_DIRS = ['packages/ui/src', 'packages/ui/stories'];
/** A change here can reach any story, so it gets a note and no links. */
const SHARED_DIRS = [
  'packages/ui/src/lib/',
  'packages/ui/src/hooks/',
  'packages/ui/guidance/',
  'packages/design-tokens/src/',
  'apps/storybook/.storybook/',
];

// GitHub rejects a comment above 65,536 characters.
const STORY_LIST_BUDGET = 40_000;
const USAGE_LIST_BUDGET = 14_000;
const MAX_STORIES_PER_FILE = 30;
const MAX_FILES_PER_NOTE = 10;
const MAX_TEXT_LENGTH = 120;

export interface Changes {
  /** Added, modified, copied or renamed (the new path). */
  present: string[];
  deleted: string[];
}

export interface StoryFile {
  path: string;
  title: string;
  component?: string;
  stories: { id: string; name: string }[];
}

export interface AffectedStories {
  /** Changed story files and the own story files of changed components. */
  direct: StoryFile[];
  /** Other story files that use a changed component or helper, with those files. */
  usages: { file: StoryFile; via: string[] }[];
  withoutStories: string[];
  removed: string[];
  shared: string[];
}

/** Parses `git diff --name-status -z`. */
export function parseNameStatus(output: string): Changes {
  const fields = output.split('\0');
  const changes: Changes = { present: [], deleted: [] };
  for (let i = 0; i < fields.length - 1; ) {
    const status = fields[i++] as string;
    // A rename and a copy list the old path first.
    if (/^[RC]/.test(status)) i++;
    const path = fields[i++];
    if (!path) throw new Error('Unexpected git diff output.');
    (status === 'D' ? changes.deleted : changes.present).push(path);
  }
  return changes;
}

/** Groups the entries of a built Storybook `index.json` by story file. */
export function parseStoryIndex(json: string): StoryFile[] {
  const entries = JSON.parse(json)?.entries;
  if (!entries || typeof entries !== 'object') throw new Error('The story index has no entries.');
  const files = new Map<string, StoryFile>();
  for (const entry of Object.values<Record<string, unknown>>(entries)) {
    const { id, name, title, importPath, componentPath, type } = entry ?? {};
    if (type !== 'story' || typeof importPath !== 'string') continue;
    if (typeof id !== 'string' || !/^[\p{L}\p{N}_-]+$/u.test(id)) continue;
    const path = posix.join(STORYBOOK_DIR, importPath);
    const file = files.get(path) ?? { path, title: String(title), stories: [] };
    if (typeof componentPath === 'string') {
      file.component = posix.join(STORYBOOK_DIR, componentPath);
    }
    file.stories.push({ id, name: String(name) });
    files.set(path, file);
  }
  return [...files.values()];
}

/** Maps each module to the modules that import it. Type-only imports do not count. */
export function importersOf(modules: Map<string, string>): Map<string, string[]> {
  const transpilers = {
    ts: new Bun.Transpiler({ loader: 'ts' }),
    tsx: new Bun.Transpiler({ loader: 'tsx' }),
  };
  const importers = new Map<string, string[]>();
  for (const [path, source] of modules) {
    const imports = transpilers[path.endsWith('.tsx') ? 'tsx' : 'ts'].scanImports(source);
    for (const { path: specifier } of imports) {
      const base = specifier.startsWith('.')
        ? posix.join(posix.dirname(path), specifier)
        : specifier.replace(/^(@vendure-io\/ui|@)\//, 'packages/ui/src/');
      const target = [base, `${base}.tsx`, `${base}.ts`].find((file) => modules.has(file));
      if (target) importers.set(target, [...(importers.get(target) ?? []), path]);
    }
  }
  return importers;
}

const isTest = (path: string) => /\.test\.tsx?$/.test(path);
const isStory = (path: string) => /\.stories\.tsx?$/.test(path);
const stem = (path: string) => posix.basename(path).replace(/(\.stories)?\.tsx?$/, '');

export function findAffectedStories(
  changes: Changes,
  storyFiles: StoryFile[],
  importers: Map<string, string[]>,
): AffectedStories {
  const byPath = new Map(storyFiles.map((file) => [file.path, file]));
  /** A component, or a helper module that stories share. */
  const isUiModule = (path: string) =>
    /\.tsx?$/.test(path) &&
    !isTest(path) &&
    (path.startsWith(COMPONENTS_DIR) || path.startsWith(STORIES_DIR));

  const direct = new Set<StoryFile>();
  const usages = new Map<StoryFile, string[]>();
  const withoutStories: string[] = [];

  for (const path of changes.present.filter(isUiModule)) {
    if (isStory(path)) {
      const file = byPath.get(path);
      if (file) direct.add(file);
      else withoutStories.push(path);
      continue;
    }
    const own = path.startsWith(COMPONENTS_DIR)
      ? storyFiles.filter(
          (file) =>
            file.component === path ||
            [stem(path), `${stem(path)}-guidance`].includes(stem(file.path)),
        )
      : [];
    for (const file of own) direct.add(file);
    const users = nearestStories(path, importers, byPath);
    for (const file of users) usages.set(file, [...(usages.get(file) ?? []), path]);
    if (own.length === 0 && users.length === 0) withoutStories.push(path);
  }

  const byTitle = (a: StoryFile, b: StoryFile) => a.title.localeCompare(b.title, 'en');
  return {
    direct: [...direct].sort(byTitle),
    usages: [...usages]
      .filter(([file]) => !direct.has(file))
      .map(([file, via]) => ({ file, via }))
      .sort((a, b) => byTitle(a.file, b.file)),
    withoutStories,
    removed: changes.deleted.filter(isUiModule),
    shared: [...changes.present, ...changes.deleted].filter(
      (path) => !isTest(path) && SHARED_DIRS.some((dir) => path.startsWith(dir)),
    ),
  };
}

/**
 * The story files that import a module. When none does, the ones that import a
 * user of the module: an internal part is only visible in those.
 */
function nearestStories(
  path: string,
  importers: Map<string, string[]>,
  byPath: Map<string, StoryFile>,
): StoryFile[] {
  const seen = new Set([path]);
  let level = [path];
  while (level.length > 0) {
    level = [...new Set(level.flatMap((module) => importers.get(module) ?? []))].filter(
      (module) => !seen.has(module),
    );
    for (const module of level) seen.add(module);
    const stories = level.flatMap((module) => byPath.get(module) ?? []);
    if (stories.length > 0) return stories;
  }
  return [];
}

/** One line without control or invisible characters, at most `MAX_TEXT_LENGTH` long. */
function singleLine(text: string) {
  const clean = [...text.replace(/[\p{C}\p{Z}]+/gu, ' ').trim()];
  return clean.length > MAX_TEXT_LENGTH
    ? `${clean.slice(0, MAX_TEXT_LENGTH - 1).join('')}…`
    : clean.join('');
}

export function codeSpan(text: string) {
  const line = singleLine(text);
  const longestRun = Math.max(0, ...(line.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longestRun + 1);
  const padding = longestRun > 0 ? ' ' : '';
  return `${fence}${padding}${line}${padding}${fence}`;
}

export function link(text: string, url: string) {
  const escaped = singleLine(text).replace(/[\\`*_[\]<>&~|$]/g, '\\$&');
  return `[${escaped || 'Untitled'}](${url})`;
}

const shortPath = (path: string) =>
  path.startsWith(COMPONENTS_DIR) ? path.slice(COMPONENTS_DIR.length) : path;

const storyFileCount = (count: number, more = '') =>
  `${count} ${more}story ${count === 1 ? 'file' : 'files'}`;

/** Keeps the lines that fit the budget and counts the rest. */
function fitLines(lines: string[], budget: number) {
  const kept: string[] = [];
  let size = 0;
  for (const line of lines) {
    size += line.length + 1;
    if (size > budget) break;
    kept.push(line);
  }
  const rest = lines.length - kept.length;
  return rest > 0 ? [...kept, `- and ${storyFileCount(rest, 'more ')}`] : kept;
}

function fileNote(label: string, paths: string[]) {
  if (paths.length === 0) return [];
  const shown = paths.slice(0, MAX_FILES_PER_NOTE).map((path) => codeSpan(shortPath(path)));
  const rest = paths.length - shown.length;
  return [`${label}: ${shown.join(', ')}${rest > 0 ? ` and ${rest} more` : ''}`];
}

function renderStories(affected: AffectedStories, previewUrl: string): string[] {
  const storyLink = (text: string, story: StoryFile['stories'][number]) =>
    link(text, `${previewUrl}/?path=/story/${encodeURIComponent(story.id)}`);
  const titleLink = (file: StoryFile) =>
    storyLink(file.title, file.stories[0] as StoryFile['stories'][number]);

  const blocks: string[] = [];
  if (affected.direct.length > 0) {
    const lines = affected.direct.map((file) => {
      const shown = file.stories.slice(0, MAX_STORIES_PER_FILE);
      const rest = file.stories.length - shown.length;
      const links = shown.map((story) => storyLink(story.name, story)).join(' · ');
      return `- **${titleLink(file)}:** ${links}${rest > 0 ? ` and ${rest} more` : ''}`;
    });
    blocks.push('**Stories of the changed files**', fitLines(lines, STORY_LIST_BUDGET).join('\n'));
  }
  if (affected.usages.length > 0) {
    const lines = affected.usages.map(
      ({ file, via }) =>
        `- ${titleLink(file)}: ${via
          .slice(0, 3)
          .map((path) => codeSpan(shortPath(path)))
          .join(', ')}${via.length > 3 ? ` and ${via.length - 3} more` : ''}`,
    );
    const count = lines.length;
    blocks.push(
      [
        `<details${affected.direct.length === 0 ? ' open' : ''}>`,
        `<summary>${storyFileCount(count, affected.direct.length > 0 ? 'more ' : '')} ${count === 1 ? 'uses' : 'use'} a changed file</summary>`,
        '',
        ...fitLines(lines, USAGE_LIST_BUDGET),
        '',
        '</details>',
      ].join('\n'),
    );
  }
  blocks.push(
    ...fileNote('Changed, but without a story in this Storybook', affected.withoutStories),
    ...fileNote('Removed', affected.removed),
    ...fileNote('Shared files changed too, and can affect any story', affected.shared),
  );
  return blocks.length > 0
    ? blocks
    : ['No component or story changed, so there are no story links.'];
}

export interface CommentInput {
  previewUrl: string;
  headSha: string;
  repository: string;
  pullNumber: string;
  /** The reason in place of the stories when they could not be read. */
  affected: AffectedStories | { unavailable: string };
}

export function renderComment(input: CommentInput): string {
  const { previewUrl, headSha, repository, pullNumber, affected } = input;
  if (!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(previewUrl)) {
    throw new Error('The deploy step returned no valid preview URL.');
  }
  if (!/^[0-9a-f]{40}$/.test(headSha)) throw new Error('Invalid head commit.');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('Invalid repository.');
  if (!/^\d+$/.test(pullNumber)) throw new Error('Invalid pull request number.');

  const commitUrl = `https://github.com/${repository}/pull/${pullNumber}/commits/${headSha}`;
  return `${[
    // The workflow finds its comment by this marker.
    `Storybook-Preview-URL: ${previewUrl}`,
    `Built from commit [\`${headSha.slice(0, 7)}\`](${commitUrl}).`,
    ...('unavailable' in affected
      ? [`No story links: ${affected.unavailable}`]
      : renderStories(affected, previewUrl)),
  ].join('\n\n')}\n`;
}

function git(...args: string[]) {
  const result = Bun.spawnSync(['git', ...args]);
  if (!result.success) throw new Error(`git ${args[0]} failed.`);
  return result.stdout.toString();
}

/** `HEAD` is the merge commit that GitHub made, so its first parent is the base. */
function readChanges(headSha: string): Changes {
  const parents = git('rev-list', '--parents', '-n', '1', 'HEAD').trim().split(' ').slice(1);
  if (parents.length !== 2 || parents[1] !== headSha) {
    throw new Error('HEAD is not the merge commit of the pull request.');
  }
  return parseNameStatus(git('diff', '--name-status', '-z', '-M', 'HEAD^1', 'HEAD'));
}

export function readModules(root: string): Map<string, string> {
  const modules = new Map<string, string>();
  for (const dir of MODULE_DIRS) {
    for (const file of readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })) {
      const path = posix.join(dir, file);
      if (!/\.tsx?$/.test(path) || isTest(path)) continue;
      modules.set(path, readFileSync(join(root, path), 'utf8'));
    }
  }
  return modules;
}

function readAffectedStories(headSha: string): CommentInput['affected'] {
  let unavailable = 'the built Storybook has no readable story index.';
  try {
    const storyFiles = parseStoryIndex(
      readFileSync(join(STORYBOOK_DIR, 'storybook-static/index.json'), 'utf8'),
    );
    unavailable = 'the changed files could not be read.';
    const changes = readChanges(headSha);
    unavailable = 'the component imports could not be read.';
    return findAffectedStories(changes, storyFiles, importersOf(readModules('.')));
  } catch {
    // The preview itself works, so the comment still links to it.
    console.warn(`No story links: ${unavailable}`);
    return { unavailable };
  }
}

if (import.meta.main) {
  const { PREVIEW_URL = '', HEAD_SHA = '', PR_NUMBER = '', GITHUB_REPOSITORY = '' } = process.env;
  const { COMMENT_FILE } = process.env;
  if (!COMMENT_FILE) throw new Error('COMMENT_FILE is not set.');
  const comment = renderComment({
    previewUrl: PREVIEW_URL,
    headSha: HEAD_SHA,
    repository: GITHUB_REPOSITORY,
    pullNumber: PR_NUMBER,
    affected: readAffectedStories(HEAD_SHA),
  });
  writeFileSync(COMMENT_FILE, comment);
}
