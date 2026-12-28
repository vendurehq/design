/**
 * Run the unit tests of @vendure-io/ui that a pull request can affect:
 * `bun test --changed` against the base branch of the merge commit (HEAD^1).
 * Bun follows the imports of each test file, also through the
 * `@vendure-io/ui/*` alias. See docs/task-runner.md.
 *
 * - The package exports test reads the exports map and the file tree, not
 *   imports, so it always runs.
 * - When Bun selects no test file, or its output does not say what it
 *   selected, all ui tests run.
 * - A failure stops the script with the exit code of Bun. There is no retry.
 *
 * Nx does not cache this run.
 */
import path from 'node:path';

const UI = path.join(import.meta.dirname, '..', 'packages', 'ui');
const EXPORTS_TEST = 'src/package-exports.test.ts';

function bunTest(...args: string[]): { code: number; output: string } {
  const result = Bun.spawnSync(['bun', 'test', ...args], {
    cwd: UI,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const output = result.stdout.toString() + result.stderr.toString();
  process.stdout.write(output);
  return { code: result.exitCode, output };
}

/** True when the `--changed` run says that it ran at least one test file. */
export const ranChangedTests = (output: string) =>
  /--changed: .*running [1-9]\d*\/\d+ test files/.test(output);

function run(): number {
  const changed = bunTest('--changed=HEAD^1');
  if (changed.code !== 0) return changed.code;
  if (!ranChangedTests(changed.output)) {
    console.log('ui unit tests: --changed selected no test file. Running all ui tests.');
    return bunTest().code;
  }
  return bunTest(EXPORTS_TEST).code;
}

if (import.meta.main) process.exit(run());
