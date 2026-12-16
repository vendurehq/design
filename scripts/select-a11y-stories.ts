/**
 * Select the story files that the pull request a11y gate must scan.
 *
 * The selection walks the importers of each changed file in the module graph of
 * the Storybook build (`storybook build --stats-json`). Each case that the graph
 * cannot prove selects the full run. See docs/testing.md.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export interface Change {
  status: string;
  path: string;
}

export interface Stats {
  modules: { name: string; reasons?: { moduleName: string }[] }[];
}

export interface Selection {
  mode: 'all' | 'related' | 'none';
  stories: string[];
  reason: string;
}

// Paths that cannot change how a story renders. A file that the module graph
// holds is never ignored, whatever this list says.
const NOT_UI = [
  /\.md$/,
  /^(docs|skills|evals|license)\//,
  /^packages\/design-lint\//,
  /^packages\/.+\.test\.tsx?$/,
  /^apps\/storybook\/(visual\/|playwright\.config\.ts$)/,
  /^scripts\/(generate-skill-references|validate-skills)\.ts$/,
  /^biome\.json$/,
  /^\.github\/(?!workflows\/ci\.yml$)/,
];

// Only files in these folders can select a part of the stories.
const SELECTABLE = /^packages\/ui\/(guidance|src|stories)\//;
const STORY = /^packages\/ui\/stories\/.+\.stories\.tsx?$/;

const all = (reason: string): Selection => ({ mode: 'all', stories: [], reason });

/** The story files that import `file`, directly or not. `null` means: cannot tell. */
function storiesFor(file: string, importers: Map<string, string[]>): string[] | null {
  const stories = new Set<string>();
  const seen = new Set([file]);
  const queue = [file];
  for (let current = queue.pop(); current !== undefined; current = queue.pop()) {
    const isStory = STORY.test(current);
    if (isStory) stories.add(current);
    for (const importer of importers.get(current) ?? []) {
      // Storybook's generated entry imports each story file.
      if (importer.startsWith('/virtual:')) {
        if (isStory) continue;
        return null;
      }
      // For example the preview: its imports apply to each story.
      if (!SELECTABLE.test(importer)) return null;
      if (!seen.has(importer)) {
        seen.add(importer);
        queue.push(importer);
      }
    }
  }
  return stories.size > 0 ? [...stories] : null;
}

export function selectStories(changes: Change[], stats: Stats): Selection {
  if (changes.length === 0) return all('the diff is empty');

  const toRepoPath = (name: string) =>
    name.startsWith('/virtual:') ? name : path.posix.join('apps/storybook', name);
  const importers = new Map(
    stats.modules.map((module) => [
      toRepoPath(module.name),
      (module.reasons ?? []).map((reason) => toRepoPath(reason.moduleName)),
    ]),
  );
  if (importers.size === 0) return all('the module graph is empty');

  const stories = new Set<string>();
  for (const change of changes) {
    const inGraph = importers.has(change.path);
    if (!inGraph && NOT_UI.some((pattern) => pattern.test(change.path))) continue;
    if (change.status !== 'A' && change.status !== 'M') {
      return all(`${change.path} was deleted, renamed or changed type`);
    }
    if (!inGraph || !SELECTABLE.test(change.path)) {
      return all(`${change.path} can change any story, or the graph does not hold it`);
    }
    const related = storiesFor(change.path, importers);
    if (!related) return all(`the importers of ${change.path} do not end at story files`);
    for (const story of related) stories.add(story);
  }

  return stories.size > 0
    ? { mode: 'related', stories: [...stories].sort(), reason: 'stories that import the changes' }
    : { mode: 'none', stories: [], reason: 'no change can affect a story' };
}

function git(...args: string[]): string {
  const result = Bun.spawnSync(['git', ...args]);
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  return result.stdout.toString();
}

function selectForPullRequest(): Selection {
  if (process.env.GITHUB_EVENT_NAME !== 'pull_request') return all('not a pull request');
  // The checkout is the merge commit, so its first parent is the base branch.
  git('rev-parse', '--verify', 'HEAD^2');
  const fields = git('diff', '--name-status', '--no-renames', '-z', 'HEAD^1', 'HEAD').split('\0');
  const changes: Change[] = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    changes.push({ status: fields[i], path: fields[i + 1] });
  }
  const stats = JSON.parse(
    readFileSync('apps/storybook/storybook-static/preview-stats.json', 'utf8'),
  );
  return selectStories(changes, stats);
}

if (import.meta.main) {
  let selection: Selection;
  try {
    selection = selectForPullRequest();
  } catch (error) {
    selection = all(`selection failed: ${error}`);
  }

  console.log(`a11y stories: ${selection.mode} (${selection.reason})`);
  for (const story of selection.stories) console.log(`  ${story}`);

  // One Jest path pattern per story file. An empty file means: run all.
  const patterns = selection.stories.map((story) => `/${story.replace(/[.]/g, '\\.')}$`);
  writeFileSync(
    path.join(process.env.RUNNER_TEMP ?? '.', 'a11y-stories.txt'),
    patterns.map((p) => `${p}\n`).join(''),
  );
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `mode=${selection.mode}\n`);
  }
}
