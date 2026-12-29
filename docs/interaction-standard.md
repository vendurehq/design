# Interaction standard

How a Vendure app behaves when a user navigates, waits, searches, edits and watches live data.

Two rules come first. A user who returns to a list lands on the record that they left. A user who loses access never sees records of the previous account. When these rules conflict, access wins.

This page is guidance for consumers. The packages do not fetch data, cache it or check permissions, so they cannot enforce these rules. [What the components do](#what-the-components-do) lists the behavior that you get from the packages.

## Navigation and loading

The **scope** of data is the identity and context that it belongs to, such as the account, project or channel. Reuse data only inside the same scope.

| State | When | Display | Recovery |
| --- | --- | --- | --- |
| Cold | No authorized data for this region yet | Keep the stable shell. Show one accessible loading state in the missing region. | Replace it with content, confirmed emptiness or an error with retry. |
| Warm | Cached data from the same scope | Render the data at once. Refresh in the background. | Replace the data when the refresh succeeds. |
| Stale | A refresh fails for a transient reason, or a live connection drops | Keep the content. Say that it can be out of date, and when the server last confirmed it. | Offer a retry. Reconcile on reconnect. |
| Denied | The server denies access, or the identity changes | Hide protected content at once. | Cancel old reads, reject late results and check permissions before you render. |

A denied response is not a transient failure. Do not keep the content as stale data.

If only secondary data is missing, keep the title, context and available actions. Retry only the affected section.

- Keep filters, sort and page in the URL.
- On Back, restore scroll and focus to the originating row. If the row is gone, move focus to a sensible place, such as the next row or the list heading.
- Use links for destinations. Direct entry, touch and "open in new tab" must work.
- Hover and focus may start a read that changes nothing. They never start a write.

## Commands and shortcuts

- Offer the same permitted actions in menus, shortcut help and the command palette.
- Mod+K opens the command palette, which includes search. Mod is ⌘ on Apple platforms and Ctrl elsewhere.
- Escape closes the top layer and restores focus.
- Every action also works without a shortcut.

A shortcut does not act in these cases:

- The user is composing text with an input method.
- The key combination is a browser command that the user expects.
- A dialog is open, and the action is behind it.
- The user types a character in a text field.
- The user turned off single-key shortcuts. Give a single-key shortcut to one focused control, or let the user turn it off.

[Commands and shortcuts](./commands.md) defines the command fields, collisions, cleanup, keys and test cases.

## Search and lists

- Discard the response of a superseded search.
- Show "no results" and "search failed" as different states.
- Name the selection scope before a bulk action, such as the rows on this page or all matching records.
- In a virtualized list, keep the active row accessible.

## Forms, writes and live data

- After a failure, keep the draft fields that are safe to keep.
- Focus the first invalid input and associate it with its error.
- Prevent duplicate writes.
- Warn before the app discards work.
- For a reversible preference, show the change at once. If the server rejects it, restore the confirmed value.
- For a payment or a deployment, acknowledge the submission. Show success only after the server confirms it.
- A live update does not move focus, change a draft or move the reader in a log.
- Show a lost connection. Reconcile when it returns.
- Announce a meaningful status change. Do not read each event aloud.

## Accessibility and motion

- Every action works with a keyboard and with touch. No action or information depends on hover alone.
- Keep focus visible.
- With reduced motion, the state stays clear without animation.
- A screen reader user gets the same loading, error and success feedback as a sighted user.

The [accessibility gate](./testing.md) of this repository scans the design system stories. It does not test your app.

## Where the rules apply

| Surface | Scope to check | Watch for |
| --- | --- | --- |
| Console | Account and project | All sections above. |
| Cloud views | Account and project | All sections above. |
| Dashboard | Administrator, channel and language | Extensions use the commands and navigation of the host. |
| Authentication | Identity | Restore only safe state, and only after the identity check. |
| Onboarding | Identity | Restore only safe state, and only after the identity check. |
| Partner Portal | The signed-in user's permissions | Keep the list context and edits that the user may still access. |
| Documentation | Public content | Keep native links, anchors and search history. |
| Website | Public content | Keep native links, anchors and search history. |
| CLI | The identity and target of the command | Prompts support cancel, retry and keyboard input. Keep scripted output and exit codes stable. |

## What the components do

This is the behavior of `@vendure-io/ui` 3.0. Your app owns everything else.

| Component | Behavior | You still do this |
| --- | --- | --- |
| `LoadingState` | Stays invisible for 150 ms by default. Renders a polite live region with the text "Loading…". With reduced motion it appears without a fade. | Pass skeleton parts in the shape of the page. Use one per region that loads together. |
| `DataTable` | `rows={undefined}` draws skeleton rows. `rows={[]}` shows the empty state. With rows and `isLoading`, the rows stay and dim after a short delay. | When the scope changes, reset the row selection and pass `rows={undefined}`, with `totalItems: null` in server pagination. Never pass rows of the previous scope, including placeholder data from a query library. |
| `ErrorState` | Has `role="alert"`. Shows a retry button when you pass `onRetry`. | Decide whether a retry can help. |
| `DataTableRowLink` | Renders a link that covers its row. While rows are selected, only the name opens the item. | Restore scroll and focus on Back. The table does not. |
| `selectionStorageKey`, `useRememberedListTotal` | Keep selected row ids in session storage and a list total in local storage, under your key. | Put the account and the project or channel in the key. The packages do not clear these entries on sign-out. |
| `SearchTrigger` | Shows ⌘K or Ctrl K. | Bind the key and open the palette. |
| `CommandDialog` | On close, returns the focus to the element that had it. If that element is gone, the page heading takes the focus. | Keep it mounted and control it with `open`. |
| `hasPageKeyboard`, `isPaletteBlocked` | Say if an open layer blocks a shortcut. | Call them in each shortcut. See [Shared behavior](./commands.md#shared-behavior). |
| `SidebarProvider` | Binds Mod+B to toggle the sidebar. It does not check for text composition, text fields or open dialogs. | Account for this if your app uses Mod+B. |

## Review checklist

The [interaction review](../skills/vendure-ui/references/interaction-review.md) maps each rule to a browser check or a manual review. It also defines the evidence for a failure and for an exception.

- [ ] Exercise cold entry, warm return, delayed refresh, failed refresh, revoked access and an identity change.
- [ ] Capture each full-page placeholder that a warm visit shows.
- [ ] Check Back, direct entry and "open in new tab".
- [ ] For a palette, menu or shortcut change, run the [command test cases](./commands.md#test-cases).
- [ ] Check keyboard, touch, reduced motion, visible focus and screen reader feedback.
- [ ] Where relevant, test rejected and repeated writes, late results and reconnection.
- [ ] Before you set a performance gate, measure a baseline. Record the fixture, sample size, timing distribution and exceptions.

## Related guidance

- [Commands and shortcuts](./commands.md)
- [Interaction checks](./testing.md#interaction-checks)
- [Loading skeletons](./ui-components.md#loading-skeletons)
- [DataTable loading rows](./ui-components.md#datatable-loading-rows)
- [DataTable row links](./ui-components.md#datatable-row-links)
- [DataTable selection storage](./ui-components.md#datatable-selection-storage)
- [Loading, empty and error states](../skills/vendure-ui/references/component-decisions.md#loadingstate-emptystate-and-errorstate)
- [Command palette](../skills/vendure-ui/references/component-decisions.md#command)
- [Form composition](../skills/vendure-ui/references/component-decisions.md#form-composition)
- [Screen recipes](../skills/vendure-ui/references/screen-recipes.md)
