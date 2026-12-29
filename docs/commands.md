# Commands and shortcuts

How a Vendure app defines a command, and how the command palette, menus, shortcut help and keyboard shortcuts use that definition.

This page adds detail to [Commands and shortcuts](./interaction-standard.md#commands-and-shortcuts) in the interaction standard. It is guidance for new work, not a description of the apps today. [Console and Dashboard today](#console-and-dashboard-today) lists the current behavior and the gaps. `@vendure-io/ui` has no command registry and binds no command shortcut except Mod+B in `SidebarProvider`. [Shared behavior](#shared-behavior) lists what the package gives you.

A **command** goes to a destination or runs an action. A **shortcut scope** is the part of the app where a shortcut works. It is not the data scope of the interaction standard, which is the account, project or channel.

## One definition

Define each command once. The palette row, the menu item, the shortcut and the help row read the same definition.

| Field | Required | Rule |
| --- | --- | --- |
| ID | Yes | Unique in the app. Do not derive it from the label, and do not change it: recent picks and saved shortcuts use it. For a command on a record, add the record ID, such as `project:42`. |
| Label | Yes | Translated text. Use the page name for a destination and a verb with an object for an action, such as "Archive project". Use the same label in each place. |
| Permission | If the command needs one | The condition that the destination or action itself uses. |
| Shortcut scope | If it has a shortcut | Global, or the page that owns the command. |
| Destination or action | Exactly one | A destination is a URL. Do not write an action that only navigates. |
| Shortcut | No | One key combination. Most commands need none. |
| Confirmation | For a sensitive action | The dialog that each place opens. See [Sensitive actions](#sensitive-actions). |

Keywords, an icon and a group are optional. They change only how the user finds the command.

This example shows the fields. It is not an exported type.

```ts
const archiveProject = {
  id: 'project.archive',
  label: 'Archive project',
  permission: 'project:update',
  scope: 'project-page',
  run: () => setArchiveDialogOpen(true),
};
```

## Permissions

- Hide a command without permission in each place, and do not bind its shortcut. Also hide it while the permissions are unknown.
- Check the permission again when the command runs. It can change while the palette is open.
- The server makes the decision. A hidden command is not access control.
- A command that has permission but cannot run now stays visible and disabled. Give the reason. Its shortcut does nothing.
- The palette can explain a refused read and offer a next step, such as "Open Help". That row must not name the protected records.

## Which shortcut wins

The first owner in this list takes the key:

1. Text composition, then the browser and the operating system.
2. The top layer, such as a dialog, a sheet, a menu or the palette.
3. The focused control, such as a text field, an editor or a grid.
4. The page.
5. The app.

In an open layer, the focused control takes the key before the layer does. In a rich text editor, Mod+B makes text bold and does not toggle the sidebar.

The app reserves Mod+K, `?` and Escape. It also reserves Mod+B if it uses `SidebarProvider`. A page or an extension cannot take a reserved key for a command. Do not bind browser commands such as Mod+T, Mod+W, Mod+N, Mod+L, Mod+F or Mod+R. Do not bind Ctrl+Alt with a character. On Windows, that combination is AltGr, which types characters on many layouts.

### Collisions

| Collision | Result |
| --- | --- |
| An app key and a page or extension key | The app keeps the key. The other command has no shortcut. |
| Two owners in the same shortcut scope | Neither shortcut works. Registration order must not decide. |
| The same key in different shortcut scopes | The higher owner in the list above wins. |
| G alone, in an app with [G shortcuts](#g-shortcuts) | This is a collision with the app. |
| The same ID, two extensions | The later registration replaces the earlier one, as in the Dashboard today. |
| The same ID, an extension and the app | The app keeps its command. Keep extension IDs in their own namespace. |

A command that loses its shortcut stays in the palette and in menus, without the key hint. Report each collision in development, with both IDs. Test the built-in shortcuts for collisions.

Do not add a palette entry for a page that navigation already lists. The palette would show it two times.

## Cleanup on unmount

- The component that owns the command registers it one time. A list registers one command for the active row, not one for each row.
- On unmount, remove the palette row, the key hint, the help row and the key listener together. Cancel held G and abort a search in progress.
- Remove only your own registration. If a new owner has replaced it, the new one stays.
- A late result must not open a page or a dialog after the owner is gone.
- React StrictMode mounts two times. One registration must remain.
- When the identity or data scope changes, remove the commands, results and recent picks of the previous one.

Dashboard extension entries are different. They register when the extension loads and stay until the page reloads. If an extension component adds its own key listener, it must remove that listener on unmount.

## Keys

### Mod+K

Mod is ⌘ on Apple platforms and Ctrl elsewhere. Do not accept the other key. On macOS, Ctrl+K deletes text to the end of the line.

- Mod+K opens the palette from each page, also from a text field. It never means the search field of the page.
- Press it again to close the palette. The palette's own dialog does not block this. One press changes the state one time, also when the user holds the keys.
- While another modal dialog is open, Mod+K does nothing. The palette would lead away from the dialog and its draft. Prevent the browser default there too, so that the address bar does not take the focus.
- Each app also has a visible search button, so touch users can open the palette.

### Contextual search

- The palette is one search for the app. Put commands and records of the current page or record first. Name their context in the group heading, or in the row if results come from more than one context.
- An empty palette can show recent picks. Store them for each identity and data scope.
- Keep the selected row when late results arrive. Discard the response of a superseded search.
- `/` moves the focus to the main search field of the current page. Each page has one owner for it. If the page has no search field, `/` does nothing.

### Escape

- Escape closes the top layer only. The next press closes the next layer.
- In the palette, Escape closes the palette, also when the search field has text.
- Focus returns to the element that had it before. If that element is gone, move it to a sensible place, such as the page heading.
- During text composition, Escape cancels the composition. The layer stays open.
- No command uses Escape. A page mode, such as a selection mode, can end on Escape only when no layer is open.

### G shortcuts

The Dashboard opens a page when the user holds G and presses a letter. Extensions depend on this, so it is a compatibility constraint.

- The user must hold G. Do not accept G and then a letter after G is released. Normal typing outside a field could then open a page.
- Cancel when the user releases G or presses Escape, when the window or the page loses the focus, and when a modal dialog opens.
- Do not start in a text field, in an open layer or during text composition.
- Show the hint as "G" and the letter. Shortcut help says "Hold G, then press P".
- Holding two keys is difficult for some users. The same pages stay available in navigation and in the palette.

### Shortcut help

- `?` opens a dialog that lists the shortcuts which work on this page and in the app.
- "Keyboard shortcuts" is also a command in the palette and an item in the help or user menu. It stays available when single keys are off.
- Build the list from the command definitions. Show the keys for the user's platform.
- If single keys are off, say so in the dialog. Put the setting there.

### Turn off single keys

A page-wide shortcut that uses only character keys can fire by accident, for example with speech input. This includes `/`, `?` and G shortcuts. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) requires a way to turn off or remap these shortcuts.

- Give each user one setting, "Single-key shortcuts", for all of them. It is on by default.
- Apply a change at once, and keep it after a reload.
- When it is off, hide the key hints of these shortcuts.
- It does not change Mod combinations, Escape, or keys of a focused control, such as the arrow keys in a grid.

## Native links

A palette row is an option in a listbox, not a link. The browser cannot open it in a new tab. For this reason, the palette must not be the only way to a destination.

- Each destination in the palette also has a native link in navigation or on a page.
- Menu items and navigation items for a destination render a real `<a href>`, such as the router's `Link`.
- A click handler on a link acts only on a plain primary click. Leave Mod+click, Shift+click and middle click to the browser.
- A shortcut handler leaves Enter to a focused link.
- Navigation from a shortcut uses the same router and the same unsaved-changes warning as a link.

## Sensitive actions

A sensitive action deletes data, affects many records, costs money or has an effect outside the app.

- Each place opens the same [`ConfirmDialog`](../skills/vendure-ui/references/component-decisions.md#confirmdialog). A shortcut or a palette row never runs the action directly.
- The palette closes first. The component that owns the action renders the dialog, because the palette is gone.
- The key press that opens the dialog must not confirm it. `ConfirmDialog` with `variant="default"` puts the focus on Confirm, so a held Enter key is a risk. Ignore repeated key events, or open the dialog after the key is released.
- Do not give a destructive action a single-key shortcut.
- Check the permission again on confirm. Prevent a second submission.
- After the dialog closes, return the focus to where it was before the palette opened.

## Console and Dashboard today

This table is the current behavior, from the source of both apps in December 2026.

| Topic | Console | Dashboard |
| --- | --- | --- |
| Source of commands | A typed list of pages, plus projects, environments and accounts | Navigation items, `commandPaletteItems` and `commandPaletteSources` |
| IDs | A place prefix and a page key | The navigation item ID. Extension entries get the prefix `extension:`. |
| Permission | Each check of a page must pass. One check can accept any of several permissions. | `requiresPermission` accepts any of the listed permissions. A source is not called without permission. |
| Destination or action | A route target. The palette navigates or switches the account. | Exactly one of `url` and `onSelect` |
| Ranking | Current environment and project first | Pages first, then sources in registration order. A source can put its empty-search entries first. |
| Other shortcuts | `/` for the search field of a page | Hold G and press the letter from `navMenuItem.shortcut`. Releasing G, Escape or leaving the window cancels. |
| Collisions | No check | Built-in G shortcuts win. Two extensions with the same key both lose it. Development throws an error. |
| Native links | Navigation uses router links and leaves modified clicks to the browser | Navigation items and flyouts use router links |
| Sensitive actions | Not in the palette. Pages use `ConfirmDialog`. | Pages and bulk actions use `ConfirmDialog`. An `onSelect` entry gets no confirmation from the palette. |

### What the pilots must change

"Yes" means that the app has the gap today.

| Gap | Console | Dashboard |
| --- | --- | --- |
| Ctrl+K also opens the palette on Apple platforms | Yes | Yes |
| Mod+K does not work on a layout without a K, such as Cyrillic | Yes | Yes |
| Mod+K has no check for text composition or another open dialog | Yes | Yes |
| The palette opens and closes repeatedly while the user holds Mod+K | Yes | No |
| Single keys have no setting | Yes, `/` | Yes, G shortcuts |
| There is no shortcut help | Yes | Yes |
| G shortcuts start behind an open dialog, and an opening dialog does not cancel them | Not applicable | Yes |

### Dashboard extension API

These rules need no new required field and remove none.

- `id`, `title`, `requiresPermission`, `url` and `onSelect` are the definition of an extension command. `title` is the label.
- An extension sets a shortcut only with `navMenuItem.shortcut`. Keep its type and its collision rules. A `commandPaletteItems` entry has no shortcut.
- Keep the replacement of an earlier entry with the same ID. Keep the order that sources and their results have. The Dashboard does not sort or filter source results.
- Use `url` for a destination, not `onSelect` with `navigate`.
- `onSelect` runs after the palette closes and receives only `navigate`. For a sensitive action, open the page that owns the action and confirm there.

## With TanStack Hotkeys

These notes apply to `@tanstack/react-hotkeys` 1.1.0.

| Rule | Setting or default |
| --- | --- |
| Mod, composition, layouts and text fields | The defaults follow the rules above. `Mod+K` works in a text field. Bind `?`, not Shift+/. |
| One press, one toggle | `requireReset: true` on Mod+K |
| Mod+K while another dialog is open | Check `isPaletteBlocked()` in the callback, not in `enabled`. The shortcut stays active, so the default action of the browser stays blocked. |
| Collisions | The default `conflictBehavior: 'warn'` runs **both** callbacks in the same scope. Disable both shortcuts yourself. Test the built-in ones with `findAppHotkeyConflicts`. |
| Page before app | Put page shortcuts in a named scope. |
| Escape | Leave it to the dialog and menu components. A shortcut in a named scope takes Escape from an open ARIA dialog. |
| Dialogs | An open dialog does not suspend shortcuts by itself. Pass `enabled: hasPageKeyboard` to each page shortcut. |
| Single keys off | `suspendCharacterKeys` on the root provider. It includes page-wide shortcuts that use only characters. |
| G shortcuts | Do not use a sequence such as `['G', 'P']`. It accepts P for one second after the user releases G. Enable the letter shortcuts only while G is held. |
| Cleanup | `useHotkey` removes the shortcut on unmount. Remove the palette and help rows with it. |

## Shared behavior

`@vendure-io/ui` has the behavior that is the same in Console and Dashboard. The app keeps the rest.

| Behavior | Owner |
| --- | --- |
| Which open layer blocks a shortcut | `hasPageKeyboard()` and `isPaletteBlocked()` from [`lib/shortcut-layers`](./ui-components.md#shortcut-layers--shortcuts-and-open-layers) |
| Focus when the palette closes | `CommandDialog` |
| Command registry, extension API, collisions and G shortcuts | App |
| Key listener, such as TanStack Hotkeys | App |
| Routes, permissions, recent picks and the "Single-key shortcuts" setting | App |

The Storybook page "Patterns/Commands and Shortcuts" connects an example registry to these parts. It shows a collision, an owner that unmounts, open layers and the focus.

### Why there is no shared registry

- **The registries have different inputs.** Console registers a fixed set of typed IDs while their owner is mounted. The Dashboard reads navigation items and extension entries that stay until the page reloads. A shared type needs options that only one app uses.
- **The collision rules have different results.** In Console, each owner of a shared key loses it. In the Dashboard, a built-in G shortcut wins over an extension.
- **Only the Dashboard has G shortcuts.**
- **The apps use different versions of TanStack Hotkeys**, 1.0.1 and 1.1.0. Its registrations are in one manager for each installed copy. A dependency in the package can add a second manager, and the two do not see each other's shortcuts.

### Why there is no separate package

The two functions read the roles and `data-slot` values that the components in `@vendure-io/ui` render. In one package, a component and its selector change in the same release. Both apps already install `@vendure-io/ui`.

### Release and migration

The change adds one import path and removes none, so it is a minor change. It ships with the next `@vendure-io/ui` 3.0 prerelease after `3.0.0-next.13`. It needs no new version of `@vendure-io/design-tokens` and no new peer dependency.

| Package | Console | Dashboard | For the migration |
| --- | --- | --- | --- |
| `@vendure-io/ui` | `3.0.0-next.12` | `3.0.0-next.13` | The first release after `3.0.0-next.13` |
| `@vendure-io/design-tokens` | `3.0.0-next.5` | `3.0.0-next.5` | No change |
| `@tanstack/react-hotkeys` | `1.0.1` | `1.1.0` | No change. The versions can stay different. |

The update alone is safe. An app that keeps its own focus return has two handlers for the same close. `CommandDialog` moves the focus first and the handler of the app runs after it, so the result of the app stays. Remove the handler of the app in the same pull request, so that one place has the rule.

Do these steps in each app, in one pull request:

1. Update `@vendure-io/ui` to the release with `lib/shortcut-layers`.
2. Replace the local selectors for open layers.
3. Remove the code that saves and restores the focus around `CommandDialog`.
4. Run the [test cases](#test-cases) for dialogs and for the focus.

| App | Remove | Use |
| --- | --- | --- |
| Console, `commands.tsx` | `OPEN`, `MODAL`, `LAYER`, `PALETTE`, `behindModal()` | `isPaletteBlocked()` for `palette.toggle`, `!hasPageKeyboard()` for the other commands |
| Console, `command-palette.tsx` | `returnFocus()` and the `opener` ref | `CommandDialog` |
| Dashboard, `shortcut-layers.ts` | The file | `hasPageKeyboard()` for `?` and the G shortcuts. In the `focusin` listener, `!hasPageKeyboard()` replaces `isInLayer(event.target)`. |
| Dashboard, `command-palette.tsx` | `returnFocusRef` and its layout effect | `CommandDialog`, and `!isPaletteBlocked()` for Mod+K |

Keep the state that reopens the palette in the app. Also keep the code that runs a picked command after the palette closes.

### Known limitation of the sidebar

`SidebarProvider` binds Mod+B on `window` and does not use `lib/shortcut-layers`. It toggles the sidebar behind an open dialog and while a text field has the focus. This change does not fix that. Both apps have this behavior.

## Test cases

Use synthetic records. Run each case with the keyboard only, unless it says otherwise.

### Registration

- [ ] Mount and unmount a page with a command. Its palette row, key hint, help row and shortcut appear and disappear together. Repeat in StrictMode.
- [ ] Replace a command, then unmount the first owner. The new command still works.
- [ ] Unmount the owner while the user holds G. The letter does nothing.
- [ ] Give two commands in one scope the same key. Neither shortcut works, both rows stay, and development reports both IDs.
- [ ] Give an extension the ID or key of a built-in command. The built-in command still works.
- [ ] Remove a permission while the palette is open. The command does not run.
- [ ] Switch the account or channel. No command, result or recent pick of the previous one stays.

### Text composition

- [ ] Compose Japanese text in a text field and in the palette. Enter commits the text and opens no row. Escape cancels the composition and closes nothing.
- [ ] Press Mod+K, `/` and G during composition. No shortcut acts.

### International layouts

- [ ] Mod+K opens the palette on US, German, French AZERTY, Dvorak and Russian layouts. On Dvorak, use the key that types K.
- [ ] `?` and `/` work where the layout types them, such as Shift+7 for `/` on a German keyboard.
- [ ] AltGr characters type text and start no shortcut.
- [ ] On macOS, Ctrl+K in a text field does not open the palette.

### Dialogs

- [ ] Open a dialog with a draft. Mod+K, `/`, `?` and G shortcuts do nothing, and the draft stays.
- [ ] Open a menu in a dialog. The first Escape closes the menu and the second closes the dialog. Focus returns each time.
- [ ] Hold Mod+K. The palette opens one time.
- [ ] Close the palette after its opener is removed. Focus is on a visible element.

### G shortcuts

- [ ] Hold G and press P. The page opens.
- [ ] Press and release G, then press P. Nothing opens.
- [ ] Hold G, then switch the window, move the focus into a field or open a dialog. Press P. Nothing opens.

### Editable fields

- [ ] Type `/`, `?` and `g` in an input, a textarea, a select and a rich text editor. They have no shortcut effect.
- [ ] Press Mod+K in each field. The palette opens. Escape returns the focus and the text is unchanged.
- [ ] Press Mod+B in a rich text editor. The text changes and the sidebar does not.

### Keyboard only

- [ ] Reach and run each command without its shortcut.
- [ ] Open shortcut help from the palette while single keys are off.
- [ ] Turn off single keys. `/`, `?` and G shortcuts stop, and their hints disappear. Mod+K, Escape and arrow keys work. Reload, and the setting stays.
- [ ] With a screen reader, hear the name of the palette, the active row and the empty and error states.

### Links and confirmation

- [ ] Open a navigation item with Enter, Mod+click and middle click. The last two open a new tab.
- [ ] Find each palette destination as a native link.
- [ ] Start a sensitive action from the palette, the menu and its shortcut, if it has one. Each opens the same dialog, and nothing runs before Confirm.
- [ ] Hold Enter on that palette row. The dialog opens and does not confirm.
- [ ] Navigate with a shortcut while the page has unsaved changes. The app warns.
