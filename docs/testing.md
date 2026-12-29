# Testing

PRs targeting `main` or `v3` run the workspace build, unit tests, lint, type checks, and package checks. Only PRs targeting the stable branch (`main`) and the nightly run on `main` run the Storybook interaction and accessibility suite in CI. PRs targeting `v3` run only the [interaction checks](#interaction-checks), when the diff can affect them. For visual review, open the Storybook preview linked on the pull request. The suite lives in `apps/storybook`.

## Accessibility gate

Each scanned story is visited with [`@storybook/test-runner`](https://github.com/storybookjs/test-runner) and scanned with [`axe-playwright`](https://github.com/abhinaba-ghosh/axe-playwright) two times: once in light mode and once with the `dark` class on `<html>`. Each reported violation names its theme, for example `[dark] [serious] color-contrast`. The check reports on `serious` or `critical` axe violations; `minor`/`moderate` findings are logged but never counted. Configuration lives in `apps/storybook/.storybook/test-runner.ts`.

**The scan waits for the story to finish drawing.** Before each scan the runner waits until no finite animation or transition on the page is running, and the page body has not changed for 250 ms (this catches animations that script drives, such as recharts). Endless animations, such as a spinner, are ignored. A story still moving after 5 s fails with the names of the animations, because a scan of it would pass or fail by timing. Do not add a fixed sleep to a story. In a `play` function, wait for the state you assert with `waitFor`.

**Blocking.** A `serious` or `critical` violation in either theme fails the CI job. A pull request scans the stories that its diff can affect, see [CI](#ci). Fix the markup. Opt a story out (see below) only for a documented false positive.

The test runner renders all stories of a story file in one browser page. The gate injects axe into that page once, and each scan returns only the violations. The scan starts when the story has rendered and its `play` function has ended. If a story shows content later, for example after an entry animation, its `play` function must wait for that content. Otherwise the scan can run before the content is there. Wait for the content itself, not for a fixed time. See `DonutFiveSlices` in `packages/ui/stories/chart.stories.tsx`.

A story that renders a bare control must still give it an accessible name. Use `aria-label` on icon-only buttons and toggles, and a label connected to every input. Checkbox, RadioGroup and Switch need `aria-label` or `aria-labelledby`, because Base UI puts the `id` on a hidden input.

**Popups.** The scan covers the whole page, not only the story root, so a popup in a portal (a menu, a list, a dialog, a toast) that the `play` function leaves open is scanned too, and the wait above covers its animations. Every popup component has at least one story that ends open. The `region` rule (moderate) fires on every popup, because a portal sits outside the page's landmarks; it never blocks. In the test runner, Storybook switches CSS transitions off once a `play` function ends, so a story that scans a closing popup holds it with a script animation (`element.animate`); see `ClosingList` in the Select stories.

### Run locally

```bash
cd apps/storybook
bun run build
bunx http-server storybook-static --port 6006 &
bun run test-storybook -- --url http://127.0.0.1:6006 --ci
```

To run the stories of one component, add the story file name after the options. Jest matches it against the stories file path, and the summary counts only those stories:

```bash
bun run test-storybook -- --url http://127.0.0.1:6006 --ci list-row.stories
# Test Suites: 1 passed, 1 total
# Tests:       13 passed, 13 total
```

- Put the pattern after the options. `bun run test-storybook list-row -- --url …` hands `--url` to Jest, so the runner looks for Storybook on port 6006 and fails.
- Use a local URL (`127.0.0.1` or `localhost`). For any other host the runner switches to index-json mode. There the test files are generated from story titles (`molecules-listrow.test.js`), so a file-name pattern such as `list-row` matches nothing.
- `list-row` without `.stories` also runs `list-row-guidance.stories.tsx`.

**Focus styles in a `play` function.** The runner renders every story of a file in one page, one after the other. Before each story it presses Shift. This puts the browser back in keyboard mode. Without it, a real mouse press in an earlier story (`pressText`, `pressRowText`, `pressOpen`) stops a later `userEvent.tab()` from matching `:focus-visible`, and a check of a focus style would pass or fail depending on story order.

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

## Interaction checks

The stories under "Patterns/Loading, Save and Recovery" show how a screen waits, saves, fails and returns. The [interaction review](../skills/vendure-ui/references/interaction-review.md) maps each rule to its check. "Patterns/Commands and Shortcuts" has the checks for the [command and shortcut rules](./commands.md#shared-behavior). There are three groups of tests:

- `loading-save-recovery-interactions.stories.tsx` runs the checks on the correct examples. A `step` with the name of the rule contains the assertions of that rule.
- `interaction-regressions.stories.tsx` runs the same checks on examples with one `defect` each. A story passes only if the check fails at the step of the broken rule. It has the tag `!dev`, so the sidebar does not show it.
- `command-shortcuts-interactions.stories.tsx` checks a collision, an owner that unmounts, open layers and the focus of the palette.

The Storybook suite runs all groups. A pull request into `v3` runs only these three files, see [Pull requests into v3](#pull-requests-into-v3). To run them locally, build and serve Storybook as in [Run locally](#run-locally), then:

```bash
bun run test-storybook -- --url http://127.0.0.1:6006 --ci loading-save-recovery interaction-regressions command-shortcuts
```

### Reproduce a failure

1. Read the story name and the failed assertion in the output.
2. Run `bun run storybook` and open the story. The Interactions panel shows the step of the rule. Use the panel to go back one interaction at a time.
3. To use the example by hand, set "Server latency" to "Hold the response". Choose the response, do the action, then click "Send response".

To see a check fail, open a regression story by its URL, for example `http://localhost:6006/?path=/story/patterns-loading-save-and-recovery-regressions--refresh-clears-rows`. The browser console shows the failed assertion.

To add a rule, add a `step` to a check, a `defect` to its example, a regression story and a row in the interaction review.

### Navigation timing

`measure-return.ts` measures the time from a click on Back to the first drawn frame with the list. It measures the `ReturnToList` example and a regression that loads the list again. It has no limit and is not part of CI.

```bash
cd apps/storybook
bun scripts/measure-return.ts --url http://127.0.0.1:6006 --samples 20
bunx playwright show-trace test-results/measure-return/regression.zip
```

The samples and traces go to `apps/storybook/test-results/`, which Git ignores. Do not commit or upload them.

Baseline of 2026-12-29. Static Storybook build, Chrome Headless Shell 149, AMD Ryzen 7 7700, 400 ms server latency, warm list of 24 orders, 20 samples each, no sample removed:

| Story | Median | p95 | Maximum |
| --- | --- | --- | --- |
| `ReturnToList` | 31 ms | 32 ms | 32 ms |
| `SlowReturn` (regression) | 431 ms | 432 ms | 432 ms |

This is one machine and a small fixture, so it is not a limit for an app.

## CI

The accessibility gate runs in the `CI` job in `.github/workflows/ci.yml`. It serves the Storybook build that the `Build` step produces. It does not require secrets.

The test runner starts Chromium headless, so Playwright uses the Chrome Headless Shell. The job installs it with `playwright install --only-shell chromium`. It does not download the full Chromium build (177 MiB). Most of the time of the headless shell (114 MiB) is the unpack, not the download. The job does not cache the browser, because a cache restore also downloads and unpacks an archive of that size.

The hosted runner image has the system libraries that the headless shell needs, and Latin fonts. Thus the job does not run apt. `apps/storybook/scripts/check-browser.ts` looks for a Latin system font, then starts the headless shell and renders a page. If a check fails, the job installs the system packages with `playwright install-deps chromium` and does the checks again. The stories use the Inter, Public Sans and Geist Mono web fonts, so they do not need the CJK, Thai and Unifont packages that `install-deps` adds. The job does not use the official Playwright image (`mcr.microsoft.com/playwright`). It contains all browsers: for Playwright 1.61.1 it is 930 MiB compressed and 2.3 GiB unpacked. Its pull takes longer than the browser download.

The `CI` job runs on each pull request, and each night at 03:17 UTC on `main`. On a pull request into `v3`, the job runs only the interaction checks, see [Pull requests into v3](#pull-requests-into-v3). The nightly run scans all stories and deploys nothing. On a pull request, lint, type checks, unit tests, the build and the package checks run for the tasks that the diff reaches. The nightly run runs them all. See [Task runner](./task-runner.md#ci).

### Which stories a pull request scans

`scripts/select-a11y-stories.ts` reads the diff of the pull request and the module graph of the Storybook build (`preview-stats.json`). For each changed file it walks the importers until it reaches story files.

| Changed files | Stories scanned |
| --- | --- |
| Modules under `packages/ui/src`, `stories` or `guidance` that the graph connects only to story files | The story files that import them, directly or not, up to 12 files (see below) |
| Documentation, skills, evals, `packages/design-lint`, unit tests, other workflows | None. The job does not build Storybook, install a browser or start one |
| Only CI plumbing, with or without files from the "None" row | A fixed set of smoke story files (see below) |
| All other cases | All |

All stories run for design tokens, the Storybook setup, the test runner and its config, manifests, the lockfile, TypeScript and Nx configuration, the a11y selector and its test, a deleted or renamed file, a module that the graph does not hold, a module that the preview imports, and a path that the selector does not know. The job log names the reason and the selected files.

#### Pull requests into v3

A pull request into `v3` does not run the full suite. It scans the three files in `INTERACTION_STORIES` in `scripts/select-a11y-stories.ts`, and no other story:

- It scans them when the selection above contains one of them, also when it is a deferred story, or when the selection is all stories.
- In all other cases it scans none, and the job does not install a browser.

These stories have the same accessibility scan as in the full suite. A failed interaction check or a `serious` or `critical` violation fails the job. `measure-return.ts` does not run, and no check has a time limit for navigation.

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
