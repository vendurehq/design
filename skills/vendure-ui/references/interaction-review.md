# Interaction review

Use this checklist to review how a screen loads, refreshes, saves, fails and returns. The rules come from the [interaction standard](https://github.com/vendurehq/design/blob/main/docs/interaction-standard.md).

Do these steps for each changed screen:

1. Select the rules that apply. Write "not applicable" and the reason for the others.
2. Check each rule in a browser. Do not pass a rule from the source code alone.
3. Report each failure with the [evidence](#report-a-failure) below.

## Rules with a browser check

The "Reference" column names two stories in the design system Storybook. The first story runs the check on a correct example. The second story runs the same check on an intentional regression. The step in the test has the name of the rule. Write a check with the same method in the test suite of your app.

Hold the response of the server in the test, and release it when the assertion is done. Do not use a fixed delay.

| Rule | Requirement | How to check | Reference |
| --- | --- | --- | --- |
| `refresh-keeps-content` | A refresh keeps the content that the user can read. | Start a refresh and hold it. The rows are visible, and a status says that the refresh runs. | `RefreshKeepsRows`, `RefreshClearsRows` |
| `failed-refresh-is-stale` | A failed refresh keeps the content and says that it can be out of date. | Fail the refresh. The rows, a warning and the time of the last update are visible. | `RefreshKeepsRows`, `FailedRefreshIsSilent` |
| `failure-is-not-empty` | A failed load does not look like an empty list. | Fail the first load. An error with a retry is visible, and the empty text is not. | `FirstLoadFailsThenEmpty`, `FailureLooksEmpty` |
| `partial-retry-keeps-page` | The retry of one section does not change the other sections. | Type a draft, then fail and retry a section. The draft stays. | `PartialRetryKeepsDraft`, `RetryReloadsPage` |
| `focus-has-a-place` | When a control with focus goes away, focus moves to a related element. | Retry with the keyboard until the alert closes. Focus is on the heading of the region, not on `body`. | `RefreshKeepsRows`, `RetryLosesFocus` |
| `focus-is-not-stolen` | A late result does not move focus. | Move focus to a different control while the request is held. Release it. Focus stays. | `RetryDoesNotStealFocus`, `ResultStealsFocus` |
| `invalid-field-has-focus` | A rejected submit moves focus to the first invalid field. | Submit an empty form. The field has focus, `aria-invalid` and its error as description. | `ActionSubmitsOnce`, `InvalidFieldNotFocused` |
| `rollback-to-confirmed` | A rejected change shows the confirmed value again. | Change a value, then reject the write. The control and the message agree with the server. | `EditRollsBack`, `KeepsRejectedValue` |
| `write-is-sent-once` | One submit sends one write. | Click two times in one task, then press Enter. Count the requests, not the disabled state. | `ActionSubmitsOnce`, `SubmitsTwice` |
| `success-is-confirmed` | A consequential action shows success only after the server confirms it. | Hold the response. No success text is visible. | `ActionSubmitsOnce`, `EarlySuccess` |
| `failure-keeps-draft` | A failed write keeps the fields that are safe to keep. | Fail the write. The text is still in the field. | `ActionSubmitsOnce`, `FailureDropsDraft` |
| `reduced-motion` | With reduced motion, nothing turns and the state is still clear. | Emulate `prefers-reduced-motion: reduce` and hold the request. The icon has no animation, and the status text is visible. | `ReducedMotionAction`, `SpinnerIgnoresReducedMotion` |
| `return-shows-known-rows` | Back shows the known rows, with no placeholder. | Hold the refresh and go back. Watch the DOM: no loading state is added, not even for one frame. | `BackReturnsToRow`, `ReturnReloadsList` |
| `return-restores-place` | Back restores scroll and focus to the row that the user opened. | Scroll, open a low row, then go back. Compare the scroll position and the focused row. | `BackReturnsToRow`, `ReturnLosesPlace` |

## Rules for manual review

A test in the design system cannot check these rules, because they depend on the data, the router or the permissions of the app. Test them in the app where you can.

| Rule | How to review |
| --- | --- |
| Access wins over cached data. | Revoke access, sign out and change the account or project. No record of the previous scope shows, also not from a late response. |
| Filters, sort and page are in the URL. | Reload, and open the URL in a new tab. |
| Destinations are links. | Middle-click, or use "open in new tab". Enter the detail URL directly. |
| A superseded search result is discarded. | Answer two searches in the reverse order. |
| Live data does not move the reader. | Read and edit during an update. Disconnect, then connect again. |
| Shortcuts are safe. | Do the [command test cases](https://github.com/vendurehq/design/blob/main/docs/commands.md#test-cases). |
| Focus is always visible. | Tab through each state in light and dark mode. |
| The screen reader text is useful. | Listen to loading, failure and success. An automated check finds a live region, not a useful announcement. |
| Touch has each action. | Use a touch device or touch emulation, without hover. |
| Navigation is fast enough. | Measure it, see [Navigation timing](#navigation-timing). |

## Static lint

`no-hand-drawn-spinner-or-kbd` in `@vendure-io/design-lint` finds `animate-spin` in a `className`. It covers one cause of a `reduced-motion` failure. It does not replace the browser check.

The other rules have no lint rule, on purpose. A linter sees one file. It cannot tell if a write has a guard, if a result can arrive late or where focus goes. Do not report a violation from a code pattern alone.

## Navigation timing

Use `return-shows-known-rows` as the pass or fail check. It has no time limit, so a slow machine does not change its result.

Measure the duration separately, from the input event to the first drawn frame with the content. Do not set a limit before you have a baseline. Record these items:

- the commit, build type, browser and machine;
- the fixture, the server latency and the cache state (cold or warm);
- the sample size, median, p95 and maximum;
- each sample that you removed, and the reason.

Compare two versions only on the same machine, with the same fixture.

## Report a failure

A failure report has these items:

- the rule name, and the file and line of the cause if you know it;
- the commit, the URL or story, the browser, the viewport and the theme;
- the start state, the steps and the response that the test held, failed or released;
- the expected and the actual result;
- a trace, a recording or the failed assertion.

Repeat the steps from a new page before you report the failure. If it does not occur each time, write how many of the attempts failed.

Keep samples, traces and recordings on your machine. They can contain customer data and session tokens. Put only the summary in the review.

## Exceptions

An exception needs all of these items in the pull request:

- the rule, and the one screen or control that it applies to;
- the product or technical reason. "It was like this before" is not a reason;
- evidence of the behavior: the failed check, and for a timing exception the measured distribution;
- the effect on a user with a keyboard, a screen reader or reduced motion, and what that user gets instead;
- the person who accepted it, and the date or condition to review it again.

Keep the check. Assert the accepted behavior in it, with a comment that links the exception. Do not skip the test.

Exceptions are not possible for access: never show the records of a previous account.
