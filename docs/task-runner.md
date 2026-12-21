# Task runner

The root scripts run the package scripts through [Nx](https://nx.dev). Nx reads the targets from the `scripts` of each `package.json`, so you can also run a package script directly with `bun run <script>` in the package folder.

The configuration is in `nx.json`. Nx Cloud is off, and the Nx daemon is off.

## Commands

| Root script | Nx command | Runs |
| --- | --- | --- |
| `bun run build` | `nx run-many -t build` | `design-tokens` build, then the Storybook build |
| `bun run dev` | `nx run-many -t dev` | Storybook dev server |
| `bun run storybook` | `nx run-many -t storybook` | Storybook dev server |
| `bun run lint` | `nx run-many -t lint` | Biome in each package |
| `bun run check-types` | `nx run-many -t check-types` | `tsc` in each package, after the `design-tokens` build |
| `bun run check-freshness` | `nx run-many -t check-freshness` | Generated CSS and Grit files, then the skill references |
| `bun run test` | `nx run-many -t test` | `bun test` in each package, after the `design-tokens` build |
| `bun run pack:check` | `nx run-many -t pack:check` | `bun pm pack --dry-run` for each published package |
| `bun run clean` | `nx run-many -t clean` | Removes `packages/design-tokens/dist` |

To run one target, use `bunx nx run <project>:<target>`, for example `bunx nx run @vendure-io/ui:test`. To skip the dependencies of a target, add `--excludeTaskDependencies`. Nx gives the arguments that it does not know to the package script.

## Cache

Nx keeps the cache in `.nx/cache` and its task database in `.nx/workspace-data`. Each checkout and each worktree has its own cache. Git ignores both folders. Nx does not share the cache between checkouts, and CI does not keep the cache between runs.

| Target | Cached | Outputs |
| --- | --- | --- |
| `build` | Yes | `{projectRoot}/dist`, `{projectRoot}/storybook-static` |
| `lint`, `check-types`, `test` | Yes | None (terminal output only) |
| `check-freshness`, `pack:check`, `generate`, `clean` | No | |
| `dev`, `storybook` | No (continuous) | |

A cached target runs again when one of these inputs changes:

- a file in the package, or in a package that it depends on (`lint` reads only its own package)
- `tsconfig.base.json`, `bunfig.toml` or `bun.lock`
- the Bun version (`bun --version`)
- for `lint`: `biome.json` and `packages/design-lint/biome/`. The Storybook lint also reads `packages/ui/stories/`.
- the arguments of the command, for example `--stats-json`

A failed target is not kept as a pass. A change to `docs/` or to another file outside the packages does not run a cached target again.

`check-freshness` and `pack:check` read the Git state or write files, so they always run.

To run a target without the cache, add `--skip-nx-cache`. To remove the cache of your checkout, delete `.nx/cache` and `.nx/workspace-data`.

## CI

`.github/workflows/ci.yml` calls the root scripts. The Build step uses two commands, because only the Storybook build knows `--stats-json`:

```bash
bunx nx run-many -t build --exclude=@vendure-io/storybook
bunx nx run @vendure-io/storybook:build --excludeTaskDependencies --stats-json
```

The preview and production deployments run `storybook build` through Vercel. They do not use Nx.

## Rollback

To go back to Turborepo, revert the commits that replaced it. Then run `bun install` and delete `.nx/`. The revert restores `turbo.json`, the `turbo` dependency, the root scripts and the CI Build step.
