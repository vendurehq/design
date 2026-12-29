/**
 * Select the story files that the pull request a11y gate must scan.
 *
 * The selection walks the importers of each changed file in the module graph of
 * the Storybook build (`storybook build --stats-json`). Each case that the graph
 * cannot prove selects the full run. See docs/testing.md.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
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
  /** Related story files that the pull request does not scan. The nightly run scans them. */
  deferred?: string[];
}

// The most story files that a pull request scans when its changes reach more.
// The own stories of each change are always scanned, also past this cap.
export const STORY_CAP = 12;

// Paths that cannot change how a story renders. The module graph must not hold
// one of them: the Nx `production` input in nx.json leaves them out, so a change
// to them does not build Storybook. See `notUiInGraph`.
export const NOT_UI = [
  /\.md$/,
  /^(docs|skills|evals|license)\//,
  /^packages\/design-lint\//,
  /^packages\/.+\.test\.tsx?$/,
  /^scripts\/(generate-skill-references|validate-skills)\.ts$/,
  /^biome\.json$/,
  /^\.github\/(?!workflows\/ci\.yml$)/,
];

// CI plumbing that cannot change how a story renders. A diff of only these files
// and NOT_UI paths scans SMOKE_STORIES. The a11y selector, the test runner and
// its config are not in this list: a change to them scans all stories. ci.yml
// also holds lines that apply to all stories, see `ciLineForAllStories`.
export const CI_ONLY = [
  /^\.github\/workflows\/ci\.yml$/,
  /^scripts\/(nx-ci-cache|select-ci-scope|test-ui-changed)(\.test)?\.ts$/,
];

// A fixed set of real story files that runs the scan of a CI-only change: plain
// controls, labels on Base UI inputs, form fields, a composite table with `play`
// functions, interaction tests and a guidance story.
export const SMOKE_STORIES = [
  'button',
  'checkbox',
  'field',
  'data-table',
  'secret-value-interactions',
  'button-guidance',
]
  .map((name) => `packages/ui/stories/${name}.stories.tsx`)
  .sort();

// The interaction checks and their intentional regressions. They are the only
// stories that a pull request into v3 runs, see `onlyInteractions`.
export const INTERACTION_STORIES = [
  'packages/ui/stories/command-shortcuts-interactions.stories.tsx',
  'packages/ui/stories/interaction-regressions.stories.tsx',
  'packages/ui/stories/loading-save-recovery-interactions.stories.tsx',
];

const CI_WORKFLOW = '.github/workflows/ci.yml';

// Lines of ci.yml that apply to all stories: the Bun version that builds Storybook
// and the a11y steps.
const ALL_STORIES_LINE = /bun-version|setup-bun|a11y|test-storybook|stories/;

/** The first added or removed line of a ci.yml diff that applies to all stories. */
export function ciLineForAllStories(diff: string): string | undefined {
  return diff
    .split('\n')
    .find(
      (line) => /^[+-]/.test(line) && !/^(\+\+\+|---) /.test(line) && ALL_STORIES_LINE.test(line),
    );
}

// Only files in these folders can select a part of the stories.
const SELECTABLE = /^packages\/ui\/(guidance|src|stories)\//;
const STORY = /^packages\/ui\/stories\/.+\.stories\.tsx?$/;

const all = (reason: string): Selection => ({ mode: 'all', stories: [], reason });

const STATS = 'apps/storybook/storybook-static/preview-stats.json';
const isNotUi = (file: string) => NOT_UI.some((pattern) => pattern.test(file));
const isCiOnly = (file: string) => CI_ONLY.some((pattern) => pattern.test(file));
const toRepoPath = (name: string) =>
  name.startsWith('/virtual:') ? name : path.posix.join('apps/storybook', name);

/** The paths that the module graph holds and that NOT_UI ignores. Each one is an error. */
export function notUiInGraph(stats: Stats): string[] {
  return stats.modules.map((module) => toRepoPath(module.name)).filter(isNotUi);
}

/**
 * The selection when Nx did not build Storybook. Only a diff that NOT_UI ignores
 * in full can skip the scan. Any other diff selects all stories, and the job
 * fails, because there is no build to scan.
 */
export function selectWithoutGraph(changes: Change[]): Selection {
  if (changes.length === 0) return all('the diff is empty');
  const file = changes.find((change) => !isNotUi(change.path));
  return file
    ? all(`Storybook was not built, but ${file.path} can change a story`)
    : {
        mode: 'none',
        stories: [],
        reason: 'Storybook was not built and no change can affect a story',
      };
}

/**
 * The story files that import `file`, directly or not, with the number of import
 * steps to each. `null` means: cannot tell.
 */
function storiesFor(file: string, importers: Map<string, string[]>): Map<string, number> | null {
  const stories = new Map<string, number>();
  const depth = new Map([[file, 0]]);
  const queue = [file];
  for (const current of queue) {
    const steps = depth.get(current) ?? 0;
    const isStory = STORY.test(current);
    if (isStory) stories.set(current, steps);
    for (const importer of importers.get(current) ?? []) {
      // Storybook's generated entry imports each story file.
      if (importer.startsWith('/virtual:')) {
        if (isStory) continue;
        return null;
      }
      // For example the preview: its imports apply to each story.
      if (!SELECTABLE.test(importer)) return null;
      if (!depth.has(importer)) {
        depth.set(importer, steps + 1);
        queue.push(importer);
      }
    }
  }
  return stories.size > 0 ? stories : null;
}

/**
 * The stories that a change must scan: a changed story itself, else the story
 * files of the component (`button.stories.tsx`, `button-guidance.stories.tsx` for
 * `button.tsx`), else the related stories with the fewest import steps.
 */
function ownStories(file: string, related: Map<string, number>): string[] {
  if (STORY.test(file)) return [file];
  const name = path.posix.basename(file).replace(/\.[^.]+$/, '');
  const own = [...related.keys()].filter((story) =>
    [`${name}.stories.tsx`, `${name}-guidance.stories.tsx`].includes(path.posix.basename(story)),
  );
  if (own.length > 0) return own;
  const nearest = Math.min(...related.values());
  return [...related].filter(([, steps]) => steps === nearest).map(([story]) => story);
}

/** A fixed order that spreads the sample over the stories, not over the alphabet. */
const sampleKey = (story: string) => createHash('sha256').update(story).digest('hex');

/**
 * Keep the own stories of each change. Fill up to STORY_CAP with the other related
 * stories: fewest import steps first, then in the fixed sample order.
 */
export function capStories(
  related: Map<string, number>,
  own: Set<string>,
): { stories: string[]; deferred: string[] } {
  if (related.size <= STORY_CAP) return { stories: [...related.keys()].sort(), deferred: [] };
  const others = [...related]
    .filter(([story]) => !own.has(story))
    .sort(([a, stepsA], [b, stepsB]) => stepsA - stepsB || sampleKey(a).localeCompare(sampleKey(b)))
    .map(([story]) => story);
  const room = Math.max(0, STORY_CAP - own.size);
  return {
    stories: [...own, ...others.slice(0, room)].sort(),
    deferred: others.slice(room).sort(),
  };
}

export function selectStories(changes: Change[], stats: Stats): Selection {
  if (changes.length === 0) return all('the diff is empty');

  const importers = new Map(
    stats.modules.map((module) => [
      toRepoPath(module.name),
      (module.reasons ?? []).map((reason) => toRepoPath(reason.moduleName)),
    ]),
  );
  if (importers.size === 0) return all('the module graph is empty');

  const related = new Map<string, number>();
  const own = new Set<string>();
  let ciOnly = false;
  for (const change of changes) {
    const inGraph = importers.has(change.path);
    if (!inGraph && isNotUi(change.path)) continue;
    if (change.status !== 'A' && change.status !== 'M') {
      return all(`${change.path} was deleted, renamed or changed type`);
    }
    if (!inGraph && isCiOnly(change.path)) {
      ciOnly = true;
      continue;
    }
    if (!inGraph || !SELECTABLE.test(change.path)) {
      return all(`${change.path} can change any story, or the graph does not hold it`);
    }
    const stories = storiesFor(change.path, importers);
    if (!stories) return all(`the importers of ${change.path} do not end at story files`);
    for (const story of ownStories(change.path, stories)) own.add(story);
    for (const [story, steps] of stories) {
      related.set(story, Math.min(steps, related.get(story) ?? steps));
    }
  }

  // A product change in the same diff selects its own stories. That scan also
  // runs the CI changes, so the smoke stories are not added.
  if (related.size === 0 && ciOnly) {
    const missing = SMOKE_STORIES.find((story) => !importers.has(story));
    if (missing) return all(`the smoke story ${missing} is not in the module graph`);
    return { mode: 'related', stories: SMOKE_STORIES, reason: 'only CI plumbing changed' };
  }
  if (related.size === 0) {
    return { mode: 'none', stories: [], reason: 'no change can affect a story' };
  }
  const { stories, deferred } = capStories(related, own);
  return {
    mode: 'related',
    stories,
    deferred,
    reason:
      deferred.length > 0
        ? `${related.size} stories import the changes. The own stories and a sample of ${stories.length - own.size} more are scanned`
        : 'stories that import the changes',
  };
}

/**
 * The selection for a pull request into v3, which does not run the full suite.
 * It runs the interaction stories when the change can affect one of them, also
 * when STORY_CAP deferred it, and no other story.
 */
export function onlyInteractions(selection: Selection): Selection {
  const related = [...selection.stories, ...(selection.deferred ?? [])];
  const affected =
    selection.mode === 'all' || INTERACTION_STORIES.some((story) => related.includes(story));
  return affected
    ? {
        mode: 'related',
        stories: INTERACTION_STORIES,
        reason: `v3 runs only the interaction stories: ${
          selection.mode === 'all' ? selection.reason : 'the change reaches them'
        }`,
      }
    : {
        mode: 'none',
        stories: [],
        reason: 'v3 runs only the interaction stories, and no change can affect them',
      };
}

function git(...args: string[]): string {
  const result = Bun.spawnSync(['git', ...args]);
  if (result.exitCode !== 0) throw new Error(result.stderr.toString());
  return result.stdout.toString();
}

/** The diff of the pull request: the merge commit against its first parent, the base branch. */
export function pullRequestChanges(): Change[] {
  git('rev-parse', '--verify', 'HEAD^2');
  const fields = git('diff', '--name-status', '--no-renames', '-z', 'HEAD^1', 'HEAD').split('\0');
  const changes: Change[] = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    changes.push({ status: fields[i], path: fields[i + 1] });
  }
  return changes;
}

function select(stats: Stats | undefined): Selection {
  if (process.env.GITHUB_EVENT_NAME !== 'pull_request') return all('not a pull request');
  const changes = pullRequestChanges();
  if (changes.some((change) => change.path === CI_WORKFLOW)) {
    const line = ciLineForAllStories(git('diff', '-U0', 'HEAD^1', 'HEAD', '--', CI_WORKFLOW));
    if (line) return all(`${CI_WORKFLOW} changes a line that applies to all stories: ${line}`);
  }
  return stats ? selectStories(changes, stats) : selectWithoutGraph(changes);
}

if (import.meta.main) {
  const stats: Stats | undefined = existsSync(STATS)
    ? JSON.parse(readFileSync(STATS, 'utf8'))
    : undefined;
  const held = stats ? notUiInGraph(stats) : [];
  if (held.length > 0) {
    console.error(`The Storybook module graph holds paths that NOT_UI ignores: ${held.join(', ')}`);
    console.error('Remove them from NOT_UI and from the Nx production input.');
    process.exit(1);
  }

  let selection: Selection;
  try {
    selection = select(stats);
  } catch (error) {
    selection = all(`selection failed: ${error}`);
  }
  if (process.env.GITHUB_BASE_REF === 'v3') selection = onlyInteractions(selection);

  console.log(`a11y stories: ${selection.mode} (${selection.reason})`);
  for (const story of selection.stories) console.log(`  ${story}`);
  if (selection.deferred?.length) {
    console.log(`Deferred to the nightly run (${selection.deferred.length}):`);
    for (const story of selection.deferred) console.log(`  ${story}`);
  }

  // One Jest path pattern per story file. An empty file means: run all.
  const patterns = selection.stories.map((story) => `/${story.replace(/[.]/g, '\\.')}$`);
  writeFileSync(
    path.join(process.env.RUNNER_TEMP ?? '.', 'a11y-stories.txt'),
    patterns.map((p) => `${p}\n`).join(''),
  );
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `mode=${selection.mode}\n`);
  }
  if (selection.mode !== 'none' && !stats) {
    console.error('The stories need a scan, but Storybook was not built.');
    process.exit(1);
  }
}
