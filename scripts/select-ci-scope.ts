/**
 * Select how the CI job runs the Nx tasks of a pull request.
 *
 * `affected` runs `nx affected` on the diff of the merge commit. Nx selects each
 * task whose inputs in nx.json contain a changed file. `full` runs all tasks.
 *
 * Nx sees only the files in its projects and in the task inputs. Each other
 * changed file must be one that no task reads (NOT_UI). Any other file, and
 * each case that this script cannot prove, selects the full run.
 * See docs/task-runner.md.
 */
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type Change, NOT_UI, pullRequestChanges } from './select-a11y-stories';

export interface Scope {
  mode: 'full' | 'affected';
  reason: string;
}

/**
 * How CI runs the unit tests of `@vendure-io/ui`. `changed` runs
 * scripts/test-ui-changed.ts in place of the Nx `test` task of ui. `nx` leaves the
 * ui tests to Nx.
 */
export type UiTests = 'changed' | 'nx';

// Files outside the projects that the Nx task inputs name (`sharedGlobals`,
// `toolchain` and `biome` in nx.json). Nx selects the tasks that read them.
const TASK_INPUTS = [/^bun\.lock$/, /^bunfig\.toml$/, /^tsconfig\.base\.json$/, /^biome\.json$/];

const full = (reason: string): Scope => ({ mode: 'full', reason });

export function selectScope(changes: Change[], projectRoots: string[]): Scope {
  if (changes.length === 0) return full('the diff is empty');
  if (projectRoots.length === 0) return full('Nx found no projects');
  for (const { path: file } of changes) {
    if (projectRoots.some((root) => file.startsWith(`${root}/`))) continue;
    if (TASK_INPUTS.some((pattern) => pattern.test(file))) continue;
    if (NOT_UI.some((pattern) => pattern.test(file))) continue;
    return full(`${file} is outside the Nx projects and the task inputs`);
  }
  return { mode: 'affected', reason: 'each changed file is in a project, a task input or NOT_UI' };
}

// Inputs of a test task that `bun test --changed` in packages/ui cannot see: files
// that the ui tests read without an import, and the projects of the other test
// tasks (design-tokens, design-lint). Storybook has no test task.
const TEST_INPUTS = [
  /^bun\.lock$/,
  /^bunfig\.toml$/,
  /^tsconfig\.base\.json$/,
  /^packages\/design-tokens\//,
  /^packages\/design-lint\//,
  /^packages\/ui\/(?!src\/)/,
];

/**
 * `changed` only when the diff changes or adds files in packages/ui/src and no
 * other input of a test task. Then ui is the only affected test task, and CI runs
 * Nx without the `test` target. A delete or rename, a ui config file, a design
 * token, design-lint, the lockfile and the TypeScript base config leave the tests
 * to Nx.
 */
export function selectUiTests(scope: Scope, changes: Change[]): UiTests {
  if (scope.mode !== 'affected') return 'nx';
  let uiSource = false;
  for (const { status, path: file } of changes) {
    if (TEST_INPUTS.some((pattern) => pattern.test(file))) return 'nx';
    if (file.startsWith('packages/ui/src/')) {
      if (status !== 'A' && status !== 'M') return 'nx';
      uiSource = true;
    }
  }
  return uiSource ? 'changed' : 'nx';
}

/** The project roots from the Nx project graph. Nx keeps the graph for the next command. */
function projectRoots(): string[] {
  const dir = mkdtempSync(path.join(tmpdir(), 'nx-graph-'));
  try {
    const file = path.join(dir, 'graph.json');
    const result = Bun.spawnSync(['bunx', 'nx', 'graph', `--file=${file}`]);
    if (result.exitCode !== 0) throw new Error(result.stderr.toString());
    const graph = JSON.parse(readFileSync(file, 'utf8'));
    return Object.values<{ data: { root: string } }>(graph.graph.nodes).map(
      (node) => node.data.root,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  let scope: Scope;
  let uiTests: UiTests = 'nx';
  try {
    if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
      const changes = pullRequestChanges();
      scope = selectScope(changes, projectRoots());
      uiTests = selectUiTests(scope, changes);
    } else {
      scope = full('not a pull request');
    }
  } catch (error) {
    scope = full(`selection failed: ${error}`);
    uiTests = 'nx';
  }

  console.log(`Nx scope: ${scope.mode} (${scope.reason})`);
  console.log(`ui unit tests: ${uiTests}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `mode=${scope.mode}\nui-tests=${uiTests}\n`);
  }
}
