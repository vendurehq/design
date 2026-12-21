# Task runner

The root scripts run the package scripts through [Nx](https://nx.dev). Nx reads the targets from the `scripts` of each `package.json`, so you can also run a package script directly with `bun run <script>` in the package folder.

The configuration is in `nx.json`. Nx Cloud is off. Locally, the Nx daemon keeps the project graph between commands. CI runs without the daemon, and to turn it off locally, set `NX_DAEMON=false`.

## Commands

| Root script | Nx command | Runs |
| --- | --- | --- |
| `bun run build` | `nx run-many -t build` | `design-tokens` build, then the Storybook build with `--stats-json` |
| `bun run dev` | `nx run-many -t dev` | Storybook dev server |
| `bun run storybook` | `nx run-many -t storybook` | Storybook dev server |
| `bun run lint` | `nx run-many -t lint` | Biome in each package |
| `bun run check-types` | `nx run-many -t check-types` | `tsc` in each package, after the `design-tokens` build. `ui` has two programs, see below |
| `bun run check-freshness` | `nx run-many -t check-freshness` | Generated CSS and Grit files, then the skill references |
| `bun run test` | `nx run-many -t test` | `bun test` in each package, after the `design-tokens` build |
| `bun run pack:check` | `nx run-many -t pack:check` | `bun pm pack --dry-run` for each published package |
| `bun run clean` | `nx run-many -t clean` | Removes `packages/design-tokens/dist` |

To run one target, use `bunx nx run <project>:<target>`, for example `bunx nx run @vendure-io/ui:test`. To skip the dependencies of a target, add `--excludeTaskDependencies`. Nx gives the arguments that it does not know to the package script.

The Nx `build` target of `@vendure-io/storybook` runs the `build:stats` script (`storybook build --stats-json`). The `build` script of the package, which Vercel runs, does not write `preview-stats.json`.

### Affected tasks

To run only the tasks that your changes reach, compared with `origin/main`:

```bash
bunx nx affected -t lint check-types build test pack:check --base=origin/main
```

Nx compares the changed files, including uncommitted and untracked files, with the inputs of each task (see [Cache](#cache)). It runs each task whose inputs contain a changed file, and the dependencies of that task. A changed file that is not in a project and not in a task input selects no task. The root scripts always run all tasks.

### Type checks of `@vendure-io/ui`

`packages/ui/project.json` splits the type check into two programs:

- `check-types:src` checks `src` with `tsconfig.json`. A change to `stories/` or `guidance/` does not run it.
- `check-types:stories` checks `stories` and `guidance`, and the `src` files that they import, with `tsconfig.stories.json`.

The `check-types` target of `ui` runs both programs. Its inputs are those of `check-types:src`. The `check-types` target of `@vendure-io/storybook` depends on `ui:check-types:stories`, so `nx affected -t check-types` runs only the stories program for a change to a story. `bun run check-types` in `packages/ui` runs both programs directly.

## Cache

Nx keeps the cache in `.nx/cache` and its task database in `.nx/workspace-data`. Each checkout and each worktree has its own cache. Git ignores both folders. Nx does not share the cache between checkouts. CI keeps the cache of a pull request between its runs, see [Cache between CI runs](#cache-between-ci-runs).

| Target | Cached | Outputs |
| --- | --- | --- |
| `build` | Yes | `{projectRoot}/dist`, `{projectRoot}/storybook-static` |
| `lint`, `check-types`, `check-types:src`, `check-types:stories`, `test` | Yes | None (terminal output only) |
| `check-freshness`, `pack:check`, `generate`, `clean` | No | |
| `dev`, `storybook` | No (continuous) | |

A cached target runs again when one of these inputs changes:

- a file in the package, or in a package that it depends on (`lint` reads only its own package). `build` does not read test files, Markdown files, `visual/` or `playwright.config.ts` (the `production` input).
- `tsconfig.base.json`, `bunfig.toml` or `bun.lock`
- the Bun version (`bun --version`)
- for `lint`: `biome.json` and `packages/design-lint/biome/`. The Storybook lint also reads `packages/ui/stories/`.
- the arguments of the command, for example `--stats-json`

A failed target is not kept as a pass. A change to `docs/` or to another file outside the packages does not run a cached target again.

`check-freshness` and `pack:check` read the Git state or write files, so they always run.

To run a target without the cache, add `--skip-nx-cache`. To remove the cache of your checkout, delete `.nx/cache` and `.nx/workspace-data`.

## CI

The `CI` job in `.github/workflows/ci.yml` runs one Nx command for lint, type checks, build, tests and the package smoke test.

1. `scripts/select-ci-scope.ts` reads the diff of the merge commit against the base branch (`HEAD^1`). A deleted or renamed file gives both paths.
2. If each changed file is in an Nx project, in a task input (`bun.lock`, `bunfig.toml`, `tsconfig.base.json`, `biome.json`) or on the `NOT_UI` list of `scripts/select-a11y-stories.ts`, the job runs `nx affected -t lint check-types build test pack:check --base=HEAD^1 --head=HEAD`.
3. In all other cases the job runs `nx run-many` with the same targets: a changed root file such as `package.json`, `nx.json`, `.gitignore` or `ci.yml`, a changed CI script, an empty diff, an error, and the nightly run.

### Unit tests of `@vendure-io/ui` on a pull request

When the diff changes or adds files in `packages/ui/src` and no other input of the ui tests, `select-ci-scope.ts` writes `ui-tests=changed`. Then:

1. Nx runs the affected `lint`, `check-types`, `build` and `pack:check` tasks. It runs no `test` task: only design-tokens, design-lint and ui have one, and such a diff reaches only the ui tests. The ui type check builds design-tokens first.
2. `scripts/test-ui-changed.ts` runs `bun test --changed=HEAD^1` in `packages/ui`. Bun runs each test file that imports a changed file, directly or not, also through the `@vendure-io/ui/*` alias. Then the script runs `src/package-exports.test.ts`, because that test reads the exports map and the file tree, not imports. If Bun selects no test file, the script runs all ui tests.

Nx does not cache this run, so it cannot change a cached result of the full ui tests. A failure fails the job. There is no retry.

The tests stay with Nx for a deleted or renamed file, a change in `packages/ui` outside `src` (for example `package.json`, `tsconfig.json` or a story), a design token, `packages/design-lint`, `bun.lock`, `bunfig.toml`, `tsconfig.base.json`, and each full run. Locally, the full ui suite (37 files, 368 tests) takes about 2.4 s. `--changed` runs 1 file for a changed test, 17 files for `button.tsx` and 32 files for `lib/utils.ts`, in 0.6 s to 2.2 s.

When Nx selects no task, the log shows `No tasks were run`. An error in Nx fails the job. `bun run check-freshness` and the tests in `scripts/` always run.

The Storybook build writes the module graph that the a11y story selection reads. When Nx does not build Storybook, the selection scans no story only if each changed file is on the `NOT_UI` list. In all other cases the job fails. See [Testing](./testing.md#ci).

`scripts/select-ci-scope.test.ts` runs `nx affected --files` on this workspace for each kind of change. It fails when a config change stops Nx from selecting a task that reads the file.

The preview and production deployments run `storybook build` through Vercel. They do not use Nx.

### Cache between CI runs

On a pull request, the `CI` job keeps the Nx cache between runs. A new push takes the result of each task whose inputs did not change, and the tasks that read a changed file run again.

`scripts/nx-ci-cache.ts save` runs after the Nx step, also when a task failed. It copies to `$RUNNER_TEMP/nx-cache`:

- the cache entries of the tasks of this Nx command that ended with exit code 0, for the targets `build`, `lint`, `check-types`, `check-types:src`, `check-types:stories` and `test`. Entries of earlier runs that this run did not use are not copied. A failed task is not copied, and Nx did not write an entry for it.
- a copy of the Nx task database that holds only these entries. The copy has no task history, no running tasks and no plugin data.

Other data of `.nx/workspace-data`, such as the project graph and the file map, stays on the runner. The job has no secrets, and the cache holds no browser or Git data. The `ui` unit tests of `scripts/test-ui-changed.ts` do not use Nx, so they always run.

`actions/cache` stores the folder when its entries changed. The key holds the runner OS and architecture, the pull request number, a hash of `bun.lock` and the run ID and attempt, so a run never changes an existing entry. A run takes the newest entry of the same pull request and lockfile. GitHub gives a pull request run access to the entries of its own merge ref and of the base branch. Other pull requests, and the workflows that run on `main` or on a tag, cannot read the entries of a pull request. Nothing writes entries for `main`, so the first run of a pull request starts empty. The nightly run does not restore or save the cache, so it runs all tasks.

`scripts/nx-ci-cache.ts restore` runs before Nx. It restores nothing, and Nx runs all selected tasks, when there is no entry, when the Nx version differs, when the database fails the SQLite integrity check, or when the folder does not hold exactly the manifest, the database and one entry folder and one terminal output file for each hash. The manifest must name the database `<NX_DB_NAME>-v<number>.db` and list each hash once, as a decimal number, because the hashes become paths. Then it also deletes the folder, so that the save step writes a complete copy.

By default, Nx names the task database after the machine ID, so a new runner does not open a restored database. The job sets `NX_DB_NAME=ci`, so Nx opens `.nx/workspace-data/ci-v<schema>.db` on each runner. The schema number comes from Nx, so a new Nx version can change it. A new Nx version changes `bun.lock` and so the key.

Locally, in two new clones of this workspace with a load average of about 210 (`nx run-many -t lint check-types build test pack:check`):

| Run | Result | Time |
| --- | --- | --- |
| Cold | 18 tasks run | 96 s |
| Save | 15 entries, 17 MB (3.7 MB as `.tar.gz`) | 1.1 s |
| Restore in the second clone | 15 entries | 1.5 s |
| Warm, second clone | 15 cache hits, 3 `pack:check` runs | 8.4 s |
| Change to `packages/ui/src/lib/utils.ts` | 8 hits (design-tokens, design-lint, `storybook:lint`), the other `ui` and `storybook` tasks run | 79 s |

These times are from a loaded machine. They do not include the upload and the download of `actions/cache`. On CI, the Nx step of a full cold run took 28 s, with a critical path of 23 s (the design-tokens build, then the Storybook build).

`scripts/nx-ci-cache.test.ts` runs Nx on this workspace with a new cache folder and database. It checks that a second runner takes the task from the restored cache, and that a restore puts nothing back for a missing or extra entry, a link, a malformed manifest, a hash that is not a decimal number or is listed twice, another database name, another Nx version or a damaged database.

Limits:

- The cache helps when a push does not change the inputs of a task. A push that changes `packages/ui/src` builds Storybook again.
- A change to `bun.lock` starts with an empty cache.
- GitHub removes an entry after 7 days without use, and the oldest entries when the repository has more than 10 GB.
- Each run with new entries writes one more cache entry of a few MB.

## Rollback

To stop the CI cache, revert the commit that added it: it removes the `Restore Nx cache`, `Load Nx cache`, `Prepare Nx cache` and `Save Nx cache` steps, `NX_DB_NAME` and `scripts/nx-ci-cache.ts`. The stored entries expire after 7 days. To make all runs start empty without a revert, change `nx-v1` in the two keys of `ci.yml`.

To go back to Turborepo, revert the commits that replaced it. Then run `bun install` and delete `.nx/`. The revert restores `turbo.json`, the `turbo` dependency, the root scripts and the CI Build step.
