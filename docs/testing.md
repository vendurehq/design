# Testing

Every merged change to `@vendure-io/ui` is consumer-facing on the next publish, so CI runs a Storybook-driven accessibility gate in addition to unit tests and the build. A visual snapshot capture is available on demand and is not a gate. Both live in `apps/storybook`.

## Accessibility gate

Each scanned story is visited with [`@storybook/test-runner`](https://github.com/storybookjs/test-runner) and scanned with [`axe-playwright`](https://github.com/abhinaba-ghosh/axe-playwright) two times: once in light mode and once with the `dark` class on `<html>`. Each reported violation names its theme, for example `[dark] [serious] color-contrast`. The check reports on `serious` or `critical` axe violations; `minor`/`moderate` findings are logged but never counted. Configuration lives in `apps/storybook/.storybook/test-runner.ts`.

**Blocking.** A `serious` or `critical` violation in either theme fails the CI job. A pull request scans the stories that its diff can affect, see [CI](#ci). Fix the markup. Opt a story out (see below) only for a documented false positive.

The test runner renders all stories of a story file in one browser page. The gate injects axe into that page once, and each scan returns only the violations. The scan starts when the story has rendered and its `play` function has ended. If a story shows content later, for example after an entry animation, its `play` function must wait for that content. Otherwise the scan can run before the content is there. Wait for the content itself, not for a fixed time. See `DonutFiveSlices` in `packages/ui/stories/chart.stories.tsx`.

A story that renders a bare control must still give it an accessible name. Use `aria-label` on icon-only buttons and toggles, and a label connected to every input. Checkbox, RadioGroup and Switch need `aria-label` or `aria-labelledby`, because Base UI puts the `id` on a hidden input.

### Run locally

```bash
cd apps/storybook
bun run build
bunx http-server storybook-static --port 6006 &
bun run test-storybook -- --url http://127.0.0.1:6006 --ci
```

### Opting a story out

Set `parameters.a11y.skip` on the story or its meta:

```tsx
export const Default: Story = {
  parameters: {
    a11y: { skip: true },
  },
};
```

Only do this for a documented, unfixable false positive (e.g. a third-party icon library markup quirk). Skipping a story hides real regressions from CI, so leave a comment explaining why next to the parameter, and prefer fixing the underlying markup over skipping.

## Visual snapshots (on demand, not a gate)

A Playwright spec (`apps/storybook/visual/visual.spec.ts`) reads the built `storybook-static/index.json` and screenshots every story's `#storybook-root` at a fixed 1280x800 viewport, in light and in dark mode, with animations disabled and `prefers-reduced-motion` set to `reduce`. The images are written to `apps/storybook/visual-output/` as `<story-id>.png` and `<story-id>--dark.png`, for manual review.

There are no committed baselines and no pixel diff. Baseline PNGs are deliberately kept out of git (`visual-output/` is gitignored); download the artifact to eyeball how stories render, or compare two runs' artifacts by hand.

> Deferred, not dropped: pixel-diff visual regression (committed baselines or a hosted service like Chromatic) can be turned back on later. For now we only capture and store the snapshots.

### Run on GitHub

PR checks do not capture snapshots. To capture them for a branch, start the `Visual snapshots` workflow (`.github/workflows/visual-snapshots.yml`), then download its `visual-snapshots` artifact. You need write access to the repository.

```bash
gh workflow run visual-snapshots.yml --ref <branch>
gh run list --workflow visual-snapshots.yml --branch <branch>
gh run download <run-id> --name visual-snapshots
```

You can also use **Actions** → **Visual snapshots** → **Run workflow**. The branch must contain the workflow file, so merge `main` into an older branch first. You cannot start the workflow for a branch of a fork. Capture those locally.

The workflow is not a required check. A failed capture fails its own run and still uploads the images that it made. GitHub keeps the artifact for 14 days.

### Run locally

```bash
cd apps/storybook
bun run build
bun run test:visual
```

The PNGs land in `apps/storybook/visual-output/`. Rendering differs across OSes (fonts, subpixel), so treat local output as a rough preview, not a byte-for-byte match of the workflow artifact.

## CI

The accessibility gate runs in the `CI` job in `.github/workflows/ci.yml`. It serves the Storybook build that the `Build` step produces. It does not require secrets.

The test runner starts Chromium headless, so Playwright uses the Chrome Headless Shell. The job installs it with `playwright install --only-shell chromium`. It does not download the full Chromium build (177 MiB). Most of the time of the headless shell (114 MiB) is the unpack, not the download. The job does not cache the browser, because a cache restore also downloads and unpacks an archive of that size.

The hosted runner image has the system libraries that the headless shell needs, and Latin fonts. Thus the job does not run apt. `apps/storybook/scripts/check-browser.ts` looks for a Latin system font, then starts the headless shell and renders a page. If a check fails, the job installs the system packages with `playwright install-deps chromium` and does the checks again. The stories use the Inter, Public Sans and Geist Mono web fonts, so they do not need the CJK, Thai and Unifont packages that `install-deps` adds. The job does not use the official Playwright image (`mcr.microsoft.com/playwright`). It contains all browsers: for Playwright 1.61.1 it is 930 MiB compressed and 2.3 GiB unpacked. Its pull takes longer than the browser download.

The `CI` job runs on each pull request, and each night at 03:17 UTC on `main` and at 03:47 UTC on `v3`. GitHub runs a schedule only from `main`, so the `v3` run uses the `ci.yml` of `main` with the scripts of `v3`, and it also runs the API report. The nightly run scans all stories and deploys nothing. On a pull request, lint, type checks, unit tests, the build and the package checks run for the tasks that the diff reaches. The nightly run runs them all. See [Task runner](./task-runner.md#ci).

### Which stories a pull request scans

`scripts/select-a11y-stories.ts` reads the diff of the pull request and the module graph of the Storybook build (`preview-stats.json`). For each changed file it walks the importers until it reaches story files.

| Changed files | Stories scanned |
| --- | --- |
| Modules under `packages/ui/src`, `stories` or `guidance` that the graph connects only to story files | The story files that import them, directly or not, up to 12 files (see below) |
| Documentation, skills, evals, `packages/design-lint`, unit tests, the snapshot capture, other workflows | None. The job does not build Storybook, install a browser or start one |
| Only CI plumbing, with or without files from the "None" row | A fixed set of smoke story files (see below) |
| All other cases | All |

All stories run for design tokens, the Storybook setup, the test runner and its config, manifests, the lockfile, TypeScript and Nx configuration, the a11y selector and its test, a deleted or renamed file, a module that the graph does not hold, a module that the preview imports, and a path that the selector does not know. The job log names the reason and the selected files.

#### CI plumbing

These files do not change how a story renders (`CI_ONLY`), except for the `ci.yml` lines below:

- `.github/workflows/ci.yml`
- `scripts/nx-ci-cache.ts`, `scripts/select-ci-scope.ts`, `scripts/test-ui-changed.ts` and their tests

A pull request that adds or changes only these files, and files from the "None" row, scans a fixed set of story files: `SMOKE_STORIES` in `scripts/select-a11y-stories.ts`. The set has plain controls, labels on Base UI inputs, form fields, a composite table with `play` functions, interaction tests and a guidance story. It runs the build, the server, the browser and the scan in both themes.

- A change to `ci.yml` scans all stories when an added or removed line names the Bun version (`bun-version`, `setup-bun`) or the a11y steps (`a11y`, `test-storybook`, `stories`). This also applies when the pull request changes other files.
- A pull request that also changes a component or a story scans the stories of that change, not the smoke set.
- A pull request that also changes a file that selects all stories scans all stories.
- A deleted or renamed CI file scans all stories.
- If the module graph does not hold a smoke story, the selection scans all stories. The selector test also fails when a smoke story file is missing.

A `ci.yml` change to other lines, for example the server or the browser install, runs only with the smoke stories. The nightly run scans all stories.

#### Broad selections

When the changes reach more than 12 story files (`STORY_CAP`), the job scans these files:

1. Each changed story file.
2. The own stories of each changed module: `button.stories.tsx` and `button-guidance.stories.tsx` for `button.tsx`. If a module has no own story, the related stories with the fewest import steps.
3. Other related stories, to a total of 12: the fewest import steps first, then in a fixed order from a hash of the path. The same diff always selects the same files.

The job always scans the files of steps 1 and 2, also when they are more than 12. The log lists the files that it scans and the files that it defers. The nightly run scans all stories, so a violation in a deferred story shows on the next nightly run, not on the pull request.

A change to `button.tsx` reaches 63 story files, of which 34 import it directly. The pull request scans 12 and defers 51. Locally, a scan of 1 story file takes about 16 s, 12 files about 37 s, 63 files about 89 s and all 118 files about 134 s. About 13 s of each scan is the start of the test runner and the browser.

If Storybook was not built, the job scans no story only when each changed file is one of the paths in the "None" row. Otherwise it fails. The module graph must not hold a path from that row. If it holds one, the selection fails, so that a change to that path cannot skip the build.

The selection cannot see a class name that a component builds at run time. Tailwind generates such a class only if another scanned file contains the full name. A pull request that removes that other name does not select the component. The nightly run scans it.
