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

// Files outside the projects that the Nx task inputs name (`sharedGlobals` and
// `biome` in nx.json). Nx selects the tasks that read them.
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
  try {
    scope =
      process.env.GITHUB_EVENT_NAME === 'pull_request'
        ? selectScope(pullRequestChanges(), projectRoots())
        : full('not a pull request');
  } catch (error) {
    scope = full(`selection failed: ${error}`);
  }

  console.log(`Nx scope: ${scope.mode} (${scope.reason})`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `mode=${scope.mode}\n`);
}
