# Testing

PRs targeting `main` or `v3` run the workspace build, unit tests, lint, type checks, and package checks. Only PRs targeting the stable branch (`main`) run the Storybook interaction and accessibility suite in CI. For visual review, open the Storybook preview linked on the pull request.

## Accessibility gate

Every story is visited with [`@storybook/test-runner`](https://github.com/storybookjs/test-runner) and scanned with [`axe-playwright`](https://github.com/abhinaba-ghosh/axe-playwright) two times: once in light mode and once with the `dark` class on `<html>`. Each reported violation names its theme, for example `[dark] [serious] color-contrast`. The check reports on `serious` or `critical` axe violations; `minor`/`moderate` findings are logged but never counted. Configuration lives in `apps/storybook/.storybook/test-runner.ts`.

**The scan waits for the story to finish drawing.** Before each scan the runner waits until no finite animation or transition on the page is running, and the page body has not changed for 250 ms (this catches animations that script drives, such as recharts). Endless animations, such as a spinner, are ignored. A story still moving after 5 s fails with the names of the animations, because a scan of it would pass or fail by timing. Do not add a fixed sleep to a story. In a `play` function, wait for the state you assert with `waitFor`.

**Blocking.** A `serious` or `critical` violation in either theme fails the CI job. Fix the markup. Opt a story out (see below) only for a documented false positive.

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
