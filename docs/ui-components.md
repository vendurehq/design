# UI Components

`@vendure-io/ui` is the React component library for Vendure. Built on shadcn/ui with Tailwind v4 and React 19+.

## Setup

`@vendure-io/ui` ships raw `.tsx` source files (no pre-compiled JS). Bundlers need to be configured to transpile the package.

### Next.js

Add `@vendure-io/ui` to `transpilePackages` in your Next.js config:

```ts
// next.config.ts
const nextConfig = {
  transpilePackages: ["@vendure-io/ui"],
};

export default nextConfig;
```

This applies to both Turbopack and Webpack modes.

## Import Pattern

Components use wildcard subpath exports — there are no barrel files. Always import from the specific component path:

```tsx
import { Button } from "@vendure-io/ui/components/atoms/button";
import { Card, CardHeader, CardTitle, CardContent } from "@vendure-io/ui/components/atoms/card";
import { Dialog, DialogTrigger, DialogContent } from "@vendure-io/ui/components/atoms/dialog";
```

Utilities and hooks follow the same pattern:

```tsx
import { cn } from "@vendure-io/ui/lib/utils";
import { useIsMobile } from "@vendure-io/ui/hooks/use-mobile";
```

## Right-to-left

Switch a page to right-to-left in two places:

1. Set `dir="rtl"` on `<html>`, or on the element that wraps the right-to-left region. The page's own layout and the `rtl:` variants follow it.
2. Wrap the same region in `DirectionProvider` from `@vendure-io/ui/components/atoms/direction`. Keyboard navigation, popup sides and `start`/`end` alignment follow it.

```tsx
import { DirectionProvider } from "@vendure-io/ui/components/atoms/direction";

document.documentElement.setAttribute("dir", "rtl");

<DirectionProvider direction="rtl">
  <App />
</DirectionProvider>;
```

Popups (menus, selects, popovers, tooltips, comboboxes, hover cards) render in a portal at the end of the body. Inside a `DirectionProvider` they take the provider's direction, also when the document has another one. Use this provider, not the one from `@base-ui/react`: only this one passes the direction to the portalled popups.

Dialog, AlertDialog, Sheet and Drawer render in a portal too and take the provider's direction the same way. A Sheet's `side` is logical (`start` or `end`, plus `top` and `bottom`): in right-to-left `start` is the right edge, and the slide runs the other way. A Drawer keeps the `swipeDirection` you give it: that one is physical and does not mirror. Pick it for the language. The Sheet's close button sits at the end of the line, so it moves to the left in right-to-left.

A Sidebar's `side` is logical too, as for Sheet: `start` (the default) is the left edge in left-to-right and the right edge in right-to-left, and `end` is the other edge. The same `side` works in both directions. On mobile it opens as a Sheet from the same side. With `variant="inset"` the content pane drops its margin on the sidebar's side. The space the sidebar keeps in the layout follows `side` too, wherever the Sidebar sits in the markup. The mobile sheet has the screen-reader title "Sidebar" and description "Displays the mobile sidebar.": set them with `mobileLabels={{ title, description }}` or `messages.sidebar` (`mobileTitle`, `mobileDescription`).

A CodeBlock keeps its code left to right in a right-to-left page: the lines start at the left and scroll from there. Its header mirrors with the page.

Machine text reads left to right in a right-to-left page too, so an id like `ord_7f3a-01` or a flag like `--watch` keeps the order of its punctuation. InlineCode, the text of Kbd, the value of IdChip and SecretValue, and the field IssuedSecret shows when the clipboard fails all set `dir="ltr"`. Only the value turns: labels and buttons around it follow the page.

## Available Components

Components are split by provenance: atoms track a shadcn upstream; molecules are
Vendure-owned compositions. Prefer a molecule when it already expresses the
behavior you need instead of rebuilding it from atoms.

### Atoms

### Layout & Structure
`accordion`, `aspect-ratio`, `card`, `collapsible`, `resizable`, `scroll-area`, `separator`, `sidebar`, `tabs`

> **Collapsible.** `CollapsibleContent` eases its height open and shut on the height curve (`--ease-height`, the slow duration), so a second click mid-way reverses from where the panel is. Nothing animates on first render: a Collapsible with `defaultOpen` just shows. The panel clips its content only while the height runs, so a focus ring or a popover inside is not cut off once it is open. Under reduced motion the height snaps and only a short fade remains. Pick by the content: `Collapsible` is a bare disclosure you lay out yourself, such as a "show more" or an advanced block in a form. `CollapsibleSection` is one secondary list of rows on its own card, with a count. `Accordion` is a set of peer panels where the user compares or reads one at a time. Do not use a Collapsible for a keyboard-driven toggle the user repeats many times a day: the motion is for occasional disclosure.

### Forms & Inputs
`button`, `button-group`, `checkbox`, `combobox`, `field`, `input`, `input-group`, `input-otp`, `label`, `native-select`, `radio-group`, `select`, `slider`, `switch`, `textarea`, `toggle`, `toggle-group`

> **Toggle surface.** An outline Toggle, and an outline ToggleGroup with no spacing, sit on the outline Button surface: the card fill and `shadow-control`. A segmented switch beside a ButtonGroup in a toolbar then reads as one control family. The pressed item is the accent tint on that surface.

> **Toggle.** A disabled toggle that must say why takes `aria-disabled` in place of `disabled`, with a Tooltip that gives the reason. It keeps its tab stop and the pointer, so the tooltip opens. It looks like a disabled toggle, pressed or not: half opacity, a not-allowed cursor, no hover change. Base UI's Toggle has no `focusableWhenDisabled`, so blocking the press is your job: `onPressedChange={(_, details) => details.cancel()}`. That also stops a ToggleGroup from changing its value. Use plain `disabled` when the page already shows why.

> **Switch motion.** The thumb slides and the track fades only when the user toggles the switch (pointer or keyboard). A controlled `checked` that changes from code, such as data that loads after render, a form reset or another control, shows at once with no motion. An uncontrolled switch only changes by the user, so it always moves. Do not add your own wrapper to switch the transition off.

> **Labelling Checkbox, RadioGroup and Switch:** Base UI puts the `id` on a hidden input, not on the visible control. Because of this, `<Label htmlFor>` does not give the control an accessible name. Set `aria-label` on the control, or `aria-labelledby` with the `id` of the visible label. This note stays until a component fix lands.

### Feedback
`alert`, `alert-dialog`, `badge`, `empty`, `progress`, `skeleton`, `sonner` (toasts), `spinner`

### Overlays & Menus
`command`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `hover-card`, `menubar`, `popover`, `sheet`, `tooltip`

> **Dialog and Sheet size.** Give `DialogContent` and `SheetContent` a `size` for the job, not a width class. Dialog: `default` (440px) for a confirmation or a few fields, `lg` (560px) for a form with longer fields or a short list, `xl` (800px from 1024px) for a wide form, a table or a tree, `full` (the viewport less 1rem on each side) for a picker or a preview. Sheet (left and right): `default` (512px) for a short form or a filter, `xl` (800px) for a table or a wide form; top and bottom sheets ignore it. Without the prop the width is unchanged.

> **Drawer.** The Drawer is built on the Base UI drawer, like every other overlay. Compose its parts with the `render` prop (`<DrawerTrigger render={<Button />}>`); there is no `asChild`. Set the side with `swipeDirection` (`down` by default, or `up`, `left`, `right`), and show the drag handle with `showSwipeHandle`. Add `body { position: relative; }` to your global styles so the overlay covers the viewport on iOS Safari. Coming from 1.x or an earlier 2.0.0 beta: replace `asChild` with `render`, replace `direction` with `swipeDirection` (`top` is `up`, `bottom` is `down`), and add `showSwipeHandle` where you want the handle.

> **Triggers and `data-slot`.** A trigger (`TooltipTrigger`, `PopoverTrigger`, `HoverCardTrigger`, `DropdownMenuTrigger`, `DialogTrigger`, `AlertDialogTrigger`, `SheetTrigger`, `DrawerTrigger`, `CollapsibleTrigger`, `ContextMenuTrigger`) always marks its element with `data-<slot>`, for example `data-tooltip-trigger`. It sets `data-slot="<slot>"` only when it renders a plain element: no `render`, a render function, or an HTML element such as `<span>`. A component passed as `render` keeps its own slot: `<TooltipTrigger render={<Button />}>` renders `data-slot="button"` and `data-tooltip-trigger`. Select a trigger by `[data-tooltip-trigger]`, not by `[data-slot=tooltip-trigger]`.

### Navigation
`breadcrumb`, `navigation-menu`, `pagination`, `text-link`

> **Breadcrumb menu.** `BreadcrumbMenu` is a crumb that switches the current item, such as the environment at the start of a breadcrumb. Pass the `options` (`value`, `label`, an optional `leading` status dot and `detail`), the current `value`, `onValueChange` and a `label` that names the list. The menu opens toward the centre of the screen and stays open after a pick. Extra items, such as "Add environment", go in `children`. The data and the switch stay in your app. While the options load, pass `options={undefined}`: the open menu shows a loading row one item tall. `[]` means there are none. `BreadcrumbSearchMenu` takes the same `options`, plus `retryLabel` for its Retry row; both take `loadingLabel`.

### Data Display
`avatar`, `calendar`, `carousel`, `chart`, `kbd`, `table`

### Utility
`direction`, `item`

### Molecules

#### Application structure
`app-shell`, `page-header`, `skip-link`, `arrow-link`, `search-trigger`

> **AppShellPage.** The page inside `AppShellMain`. When it mounts, the page fades in over 220ms and rises 6px into place over 260ms on the `out` curve; with reduced motion it only fades. The sidebar and the header stay still. It is a CSS animation that runs once on mount, so a re-render or a query that refetches does not replay it. Give it a `key` that changes with the route; with TanStack Router, the pathname (a change of search params keeps the page):
>
> ```tsx
> const pathname = useLocation({ select: (location) => location.pathname });
>
> <AppShellMain>
>   <AppShellPage key={pathname}>
>     <Outlet />
>   </AppShellPage>
> </AppShellMain>
> ```
>
> A layout without AppShell (the Dashboard) gets the same motion from `pageEnterClassName` (`animate-page-enter motion-reduce:animate-page-fade`) on its own wrapper, keyed the same way. Only opacity and transform move, so nothing shifts and the page takes clicks while it settles.

> **The page frame.** `AppShellPage` is also the frame of the page, the same in every app: the page is centred in `AppShellMain`, its content is at most 1180px wide, and a 32px gutter (16px below 768px) sits on every side, the top included. The gutter is outside the 1180px. The values are the CSS variables `--app-shell-page-width` and `--app-shell-page-gutter` on the frame. The app sets no page padding or page width of its own. A page that wants a narrower column (a settings form at `max-w-4xl`) puts it inside the frame, left-aligned. A layout with its own page wrapper takes the frame from `pageFrameClassName`.

> **SearchTrigger.** The search field at the end of the top bar: a button that looks like a 28px field, with a search icon, the word "Search" and the shortcut (⌘K on Apple platforms, Ctrl K elsewhere). Its accessible name is "Search (command palette)", and it announces a dialog. It only shows the shortcut: open the palette in `onClick` and bind the same key yourself. `shortcutKey` sets the letter (`null` for none). `collapse` shrinks it to an icon button: below 768px by default (`md`), `never` or `always`.
>
> ```tsx
> <AppShellHeader>
>   …
>   <div className="ml-auto flex items-center gap-1">
>     <SearchTrigger onClick={() => setPaletteOpen(true)} />
>   </div>
> </AppShellHeader>
> ```

#### Forms & selection
`choice-card`, `combobox-free-text`, `file-dropzone`, `multi-select`, `password-input`

> **ChoiceCard.** A card the user picks from a set: a plan, a shipping method, an address, an asset. The card is the control: in a `ChoiceCardGroup` it is a radio (arrow keys move the choice), and in `<ChoiceCardGroup multiple>` a checkbox (Space toggles, `value` is an array). Base UI sets the role, `aria-checked` and the hidden form input. In a single-choice group the selected edge moves to the picked card (a 0.25s spring); arrow keys move it at once, and with reduced motion it fades. Slots: `ChoiceCardMedia` (an icon, or `variant="image"`), `ChoiceCardContent` with `ChoiceCardTitle` and `ChoiceCardDescription`, and `ChoiceCardMeta` at the end (a price). The title names the card; the description and the meta describe it. `variant="media"` is an image tile that the image fills, with the indicator in the corner; give it an `aria-label`. `ChoiceCardBadge` on the title line marks the option the customer already has ("Current"); it is separate from the selection. Slots hold text and images only, never a link or a button. Use a ChoiceCard when each option needs more than a label; a few short labels in a form are a `RadioGroup`, and a long list is a `Select`.
>
> ```tsx
> <ChoiceCardGroup aria-label="Shipping method" value={method} onValueChange={setMethod}>
>   <ChoiceCard value="express">
>     <ChoiceCardMedia><TruckIcon /></ChoiceCardMedia>
>     <ChoiceCardContent>
>       <ChoiceCardTitle>Express</ChoiceCardTitle>
>       <ChoiceCardDescription>Next working day</ChoiceCardDescription>
>     </ChoiceCardContent>
>     <ChoiceCardMeta>€12.00</ChoiceCardMeta>
>   </ChoiceCard>
> </ChoiceCardGroup>
> ```
>
> The card's border, hover, press and focus ring come from `interactiveCardVariants` (`components/molecules/interactive-card`), the look every card the user acts on shares.

> **VisibilityIcon.** An eye for a show/hide toggle: `<VisibilityIcon visible={isVisible} />`. When `visible` turns false a line draws across the eye and cuts it; when it turns true the line draws back out. It does not animate on first render, and with reduced motion the change is instant. It sizes and colours like a lucide icon. It is decorative, so label the button or menu item that holds it. An `opacity-*` class on it (to dim a hidden state) fades on the line's timing. PasswordInput and SecretValue use it.

> **FileDropzone texts.** Pass `labels` for the dropzone's own texts, or set `messages.fileDropzone` once in `FormatProvider`. A text with a value in it is a function in `labels` (`remove: (name) => ...`, `fileTooLarge: (size) => ...`, `tooManyFiles: (max) => ...`) and a `{name}`, `{size}` or `{max}` placeholder in `messages`. File sizes show the number in `FormatProvider`'s `locale` (`1,5 Mo` in `fr-FR`) and the unit from `byte`, `kilobyte` and `megabyte` (English `B`, `KB`, `MB`). `formatFileSize(bytes, { locale, units })` does the same outside the component.

#### Date & number entry/display
`date-picker`, `date-time-picker`, `date-range-picker`, `date-time`, `relative-time`, `elapsed-time`, `money`, `format-provider`

> **Calendar language.** `FormatProvider`'s `locale` formats dates and numbers. The calendar in `Calendar` and in the date pickers' popups takes its language from `calendarLocale`: month caption, weekday names, first day of the week and screen-reader labels. Pass the react-day-picker locale of the active language, imported on its own: `import { fr } from 'react-day-picker/locale/fr'`, then `<FormatProvider locale="fr-FR" calendarLocale={fr}>`. Never import the `react-day-picker/locale` barrel: it holds every language (about 1.6 MB). Without `calendarLocale` the calendar is US English. A `locale` passed to `Calendar` (or in a picker's `calendarProps`) wins.

> **Picker labels.** The clear button of each picker and the time field of `DateTimePicker` have an accessible name. Set it with `clearLabel` and `timeLabel`, or once for the app with `messages.datePicker`, `messages.dateTimePicker` and `messages.dateRangePicker`. The prop wins over `messages`.

> **Texts.** `FormatProvider`'s `messages` translates the library's texts in one place, so an app does not pass a label prop to every component. It is nested by component (`{ passwordInput: { showPassword } }`), and every group and text is optional: a text you leave out stays English. An unknown group or text is a type error, so your editor completes the keys. A component's own label prop wins over `messages`. Type your table with `FormatMessages` from `components/molecules/format-provider`:
>
> ```tsx
> import { FormatProvider, type FormatMessages } from '@vendure-io/ui/components/molecules/format-provider';
>
> const de: FormatMessages = {
>   copyButton: { copy: 'Kopieren', copied: 'Kopiert' },
>   passwordInput: { showPassword: 'Passwort anzeigen', hidePassword: 'Passwort verbergen' },
>   searchTrigger: { label: 'Suchen', commandPalette: 'Befehlspalette' },
> };
>
> <FormatProvider locale="de-DE" messages={de}>{app}</FormatProvider>;
> ```
>
> Keep the object stable (a module constant or `useMemo`), as with the other provider values. The texts today: `breadcrumb` (`loading`, the loading row and the pending crumb of BreadcrumbMenu and BreadcrumbSearchMenu; `retry`, BreadcrumbSearchMenu's Retry row; `search`, its search placeholder, with `{label}` the menu's label in lower case; `empty`, its row when the search matches nothing; `more`, BreadcrumbEllipsis's screen-reader text; `nav`, the Breadcrumb landmark's name), `carousel` (`previous`, `next`, the screen-reader texts of CarouselPrevious and CarouselNext; `region` and `slide`, the `aria-roledescription` of Carousel and CarouselItem), `anonymizedToken` (`loading`, AnonymizedToken's screen-reader text while the token loads; `obscured`, `preview`, its name while blurred and sharp; `copy`, `copied`), `checklist` (`dismiss`, `completed`, `stepDone`, `stepOpen`; `count` and `announcement` with `{done}` and `{total}`, where `formatCount` and `formatAnnouncement` win), `codeBlock` (`copyCode`, `copied`, `terminal`, `code`, `showLess`, `showMore`; `showMore` holds `{count}`, the number of hidden lines, formatted with `locale`), `combobox` (`loading`, announced while a page of options loads; `open`, `clear` and `remove`, the names of ComboboxInput's open and clear buttons and of a ComboboxChip's remove button), `command` (`title`, `description`, CommandDialog's screen-reader title and description), `comboboxFreeText` (`loading`, announced while suggestions load), `confirmDialog` (`loading`, the spinner text while the action runs; `confirm`, `cancel`), `copyButton` (`copy`, `copied`; CopyButton and CopyableText), `dataTable` (`filterValue`, the placeholder and accessible name of the filter editor's value input; `empty`, `selectAllRows`, `selectAllOnPage`, `clearPageSelection`, `selectRow` with `{row}`, `rowActions`, `columnsTrigger`, `columnsHeading`, `addFilter`, `clearFilters`, `removeFilter` and `sortLabel` with `{column}`, and `filtersCollapsed` with `{count}`; the matching entry of DataTable's `labels`, or the label prop of DataTableAddFilter, DataTableViewOptions or DataTableAppliedFilters, wins), `datePicker`, `dateRangePicker` (`clear`, the clear button's name; `placeholder`) and `dateTimePicker` (`clear`, and `time`, the time field's name; `placeholder`), `errorState` (`title`, `retry`), `dialog` (`close`, the ✕'s name and DialogFooter's Close button), `dateTime`, `elapsedTime` and `relativeTime` (`loading`, the screen-reader text while the time loads), `fileDropzone` (the rejection texts `typeNotAccepted`, `fileTooLarge` with `{size}`, `tooManyFiles` and `tooManyFilesOne` with `{max}` and `validationFailed`; `checking`, `accepted`, `remove` with `{name}`, and the size units `byte`, `kilobyte` and `megabyte`; `label`, `empty` and `drag`, the field's label and drop prompts), `idChip` (`copy`, `copied`), `issuedSecret` (`copy`, `notice`, `fallbackDescription` and `warningTitle` with `{secret}`, the `secretName`; `copied`, `warningDescription`, and IssuedSecretFooter's `done` and `closeAnyway`), `loadingState` (`loading`, LoadingState's screen-reader text), `money` (`loading`, Money's screen-reader text while the amount loads), `multiSelect` (`loading`, read in place of the selected values while the options load; `placeholder`), `pagination` (`nav`, `previous`, `next`, `previousText`, `nextText`, `more`; the names and texts of Pagination, PaginationPrevious, PaginationNext and PaginationEllipsis), `passwordInput` (`showPassword`, `hidePassword`), `tablePagination` (`nav`, `previous`, `next`, `pageSize`, the names of TablePagination's landmark, buttons and page-size selector; `range` with `{start}`, `{end}` and `{total}`, and `rangeEmpty`, the range text; `formatRange` wins over both, and DataTable's `labels.pagination` over the names), `secretValue` (`loading`, the spinner text while the value loads; `hidden`, `show`, `hide`, `copy`, `copied`, `loadError`), `sheet` (`close`, the ✕'s name), `sidebar` (`mobileTitle`, `mobileDescription`, the mobile sheet's screen-reader texts; `toggle`, the name of SidebarTrigger and SidebarRail), `skipLink` (`label`), `spinner` (`loading`, the spinner's name) and `searchTrigger` (`label`, and `commandPalette`, which the accessible name puts in brackets: "Search (command palette)"). More components join as they move to `messages`.

#### Feedback & identity
`confirm-dialog`, `state-views/*` (including `state-views/skeleton-parts`), `status-badge`, `count-badge`, `live-indicator`, `action-needed`, `chip`, `id-chip`, `copyable-text`, `copy-feedback-provider`, `anonymized-token`, `secret-value`, `issued-secret`

> **Chip remove button.** `onRemove` and `removeLabel` go together: pass both or neither. For a chip that is removable only sometimes, type the props with `ChipRemoveProps` from `components/molecules/chip`, then spread them. A `{}` else branch written inside the JSX spread does not compile.
>
> ```tsx
> import { Chip, type ChipRemoveProps } from '@vendure-io/ui/components/molecules/chip';
>
> const removeProps: ChipRemoveProps = canRemove
>   ? { onRemove: remove, removeLabel: `Remove ${name}` }
>   : {};
>
> <Chip {...removeProps}>{name}</Chip>;
> ```

> **IssuedSecret.** A secret that was just issued, such as a new API key, is copy-only: it is never rendered. One button copies it, or one button per format (`formats`). The value shows only when the clipboard write fails, in a read-only field for a copy by hand. `useIssuedSecretGuard` holds the close guard: before the first copy, a close request shows a warning, and only "Close without copying" closes. That button is `destructive-outline`, so the copy button stays the one filled button. Share one guard between `IssuedSecret` and `IssuedSecretFooter`, and pass `guard.onOpenChange` to the Dialog:
>
> ```tsx
> const guard = useIssuedSecretGuard(() => setKey(null));
> <Dialog open={key !== null} onOpenChange={guard.onOpenChange}>
>   <DialogContent>
>     <DialogHeader>
>       <DialogTitle icon={<KeyRoundIcon />}>API key created</DialogTitle>
>       <DialogDescription>Copy the key now. If you lose it, revoke it and create a new one.</DialogDescription>
>     </DialogHeader>
>     {key ? <IssuedSecret guard={guard} secretName="API key" name={key.name} value={key.value} /> : null}
>     <IssuedSecretFooter guard={guard} />
>   </DialogContent>
> </Dialog>
> ```
>
> Every built-in text is a prop (`copyLabel`, `notice`, `warningTitle`, `doneLabel`, …), so a host can translate it. A stored secret the user can load again is a `SecretValue`.

> **ActionNeeded.** The findings that need someone, such as the setup problems of a store or the alerts of a project. The header is the fold row: the `title` (the strongest text), one count badge per tone, the chevron at the end and an optional `description` under the title. The whole header folds the list. The badges show only while the list is folded. Below the header, plain rows with a divider between them: the tone icon, a short title, one sentence and one action. The tone shows on the icon and the badges only. Pass the findings worst first. In a Card, render it as the Card's only child: the whole card header becomes the fold row. `memoryKey` (a channel or project id) remembers the fold in `localStorage`; `storage` takes another store, or `null` for this visit only. A finding whose `key` the memory has not seen opens the list again. `open`, `defaultOpen` and `onOpenChange` work as on a Collapsible. `countLabel` holds the badge texts ("1 error", "2 warnings"), so a host can apply its plural rules. Renders nothing without findings.
>
> ```tsx
> import { ActionNeeded } from '@vendure-io/ui/components/molecules/action-needed';
>
> <Card>
>   <ActionNeeded
>     title="Store setup"
>     memoryKey={channel.id}
>     items={[{ key: 'shipping', tone: 'critical', title: 'No shipping method', description: 'Customers cannot check out.', action: <Button size="sm" variant="outline">Set up shipping</Button> }]}
>   />
> </Card>
> ```

#### Data display
`code-block`, `data-table/data-table`, `data-table/data-table-types`, `data-table/list-header`, `data-table/table-pagination`, `data-table/data-table-filters`, `data-table/data-table-column-header`, `list-row`, `timeline`, `checklist/checklist`, `step-indicator`, `collapsible-section`, `description-list`, `stat-card`, `illustrations/*`

> **CodeBlock texts.** `labels` translates the texts of one block: `copyCode`, `copied`, `terminal`, `code`, `showLess` and `showMore`. `showMore` holds `{count}`, the number of hidden lines, formatted with `FormatProvider`'s `locale`: `labels={{ showMore: 'Afficher {count} lignes de plus' }}`. Each text also reads `messages.codeBlock`, and `labels` wins.

> **Timeline.** A feed of events about one thing, newest first, on one rail: `<Timeline><TimelineItem><TimelineMarker tone="warning" /><TimelineContent><TimelineTitle>The server restarted.</TimelineTitle><TimelineMeta><RelativeTime value={at} /></TimelineMeta></TimelineContent></TimelineItem></Timeline>`. A TimelineMarker with children (an icon) replaces the 8px dot. TimelineDetail holds a note or an amount under the meta line. TimelineLink makes the whole entry open a page. For days, put a TimelineGroupHeading before each day's Timeline. An entry added while the page is ope
> **Checklist.** A short list of steps a person completes, with its progress: setting up a project or a store. Import from `@vendure-io/ui/components/molecules/checklist/checklist`.
>
> ```tsx
> <Checklist title="Set up your project" onDismiss={hide}>
>   {steps.map((step) => (
>     <ChecklistStep key={step.key} id={step.key} done={step.done}>
>       <ChecklistStepLabel>{step.title}</ChecklistStepLabel>
>       <ChecklistStepDescription>{step.description}</ChecklistStepDescription>
>       <ChecklistStepGuide href={step.guide.href}>{step.guide.label}</ChecklistStepGuide>
>       <ChecklistStepAction>
>         <Button size="sm" variant="secondary" render={<Link to={step.to} />} nativeButton={false}>
>           {step.actionLabel}
>         </Button>
>       </ChecklistStepAction>
>     </ChecklistStep>
>   ))}
> </Checklist>
> ```
>
> - The title row shows a count ("2 of 6") that rolls when it changes, and a thin bar. A screen reader hears the count politely when it changes.
> - Open steps come first. A done step strikes through and moves into a "Completed" group that opens and closes (`completedOpen`, `defaultCompletedOpen`).
> - `mode="system"` (default): the app sets `done` from its data, each step shows a tick, and a step that turns done moves at once. `mode="manual"`: the user checks a step off with its checkbox (`onStepCheckedChange`, or `defaultDone` to let the Checklist keep the state). A checked step stays in place while the pointer is on its row and moves when the pointer leaves it (focus, for the keyboard; 700ms after the tap, on touch). Unchecking in Completed works the same way back.
> - `ChecklistStepAction` (one Button or link) and `ChecklistStepBody` (more content across the row, such as commands) show on open steps only. `ChecklistStepDetail` is a short fact on the label's line, at the row's end, so details line up on every row; the action sits under it. `ChecklistStepGuide` is an external `ArrowLink` to the guide that opens a new tab. On a row narrower than 448px the action goes under the text.
> - `onDismiss` adds a dismiss button once every step is done; remove the Checklist in it.
> - Steps must be direct children (fragments, arrays and conditionals are fine). Every built-in text is a prop (`completedLabel`, `dismissLabel`, `stepDoneLabel`, `stepOpenLabel`, `formatCount`, `formatAnnouncement` on Checklist; `newTabLabel` on ChecklistStepGuide).
> - A step that turns done in system mode flies into Completed and plays its tick and strike as it lands. Reduced motion: nothing moves or sweeps; rows and ticks fade.
n takes `enter="new"`.

> **StepIndicator.** Where an ordered flow stands, as an `<ol>` of steps: `<StepIndicator aria-label="Signup steps"><StepIndicatorStep state="done"><StepIndicatorTitle>Account</StepIndicatorTitle></StepIndicatorStep><StepIndicatorStep state="current"><StepIndicatorTitle>Plan</StepIndicatorTitle></StepIndicatorStep></StepIndicator>`. `orientation="horizontal"` (default) is a progress track, one bar per step; `"vertical"` is a guide on a rail, with StepIndicatorContent for actions or a command under a step. `marker="number"` (default) or `"icon"`. States: `upcoming`, `current` (blue, no spinner: it waits), `running` (the only one that spins), `done`, `failed`. The current and running step get `aria-current="step"`, and each title ends with its state in words for screen readers (`stateLabels` translates them). Nothing moves on the first render. A StepIndicator is for an ordered flow; tasks the user ticks off in any order are a Checklist.

## Utilities

`@vendure-io/ui/lib/*` exports only the modules in this section: `utils`, `state-dictionary`, `tone-icons`, `date-value`, `format-relative` and `base-ui`. Every other file in `src/lib` is internal, and an import of it fails to resolve.

### `cn()` — Class Merging

Combines `clsx` and `tailwind-merge` for conflict-free class composition:

```tsx
import { cn } from "@vendure-io/ui/lib/utils";

function MyComponent({ className }: { className?: string }) {
  return <div className={cn("p-4 bg-background", className)} />;
}
```

### `state-dictionary` — state to tone mapping

`@vendure-io/ui/lib/state-dictionary` exports the `Tone` type, `defineStateEntries()` to declare a typed map from your domain states to tones and labels, `commonStates` for states every app shares, and `maxTone()` to roll several tones up to the most severe. See [StatusBadge and domain states](#statusbadge-and-domain-states) for an example.

### `tone-icons` — the icon of each tone

`@vendure-io/ui/lib/tone-icons` exports `toneIcons`, a map from each `Tone` to its Lucide icon. `StatusBadge`, `Alert` and the toasts use the same map. Use it when you draw a tone outside those components, so a tone has the same shape everywhere. `progress` maps to a loader icon that you spin.

```tsx
import { toneIcons } from "@vendure-io/ui/lib/tone-icons";

const Icon = toneIcons[tone];
<Icon aria-hidden className="size-4" />;
```

### `date-value` — calendar dates

`@vendure-io/ui/lib/date-value` converts between `Date` and the `YYYY-MM-DD` strings that the date pickers use:

- `parseCalendarDate(value)` reads `YYYY-MM-DD` as a local date, with no UTC shift.
- `formatCalendarDate(date)` writes a local date as `YYYY-MM-DD`.
- `parseInstant(value)` reads an ISO timestamp. It returns `undefined` for an empty or invalid value.
- `formatDateLabel(date, locale?)` and `formatDateRangeLabel(from, to, locale?)` give the medium date label that the pickers show.

### `format-relative` — relative time as a string

`@vendure-io/ui/lib/format-relative` formats an instant relative to now where you cannot render `RelativeTime`, such as a `title` attribute or a CSV export:

- `formatRelative(value, options?)` gives `2 hours ago` or `in 3 days`.
- `formatRelativeDuration(value, options?)` gives the length of time alone, such as `13 days`, for your own words around it.
- `FormatRelativeOptions` has `locale`, `numeric` (`formatRelative` only) and `unitStyle`.

Neither function reads `FormatProvider`: pass `locale` yourself.

```ts
import { formatRelative } from "@vendure-io/ui/lib/format-relative";

const title = formatRelative(order.placedAt, { locale: "de-DE" });
```

### `base-ui` — Base UI primitives

`@vendure-io/ui/lib/base-ui` re-exports the `@base-ui/react` primitive namespaces that the atoms wrap, for example `DialogPrimitive` and `MenuPrimitive`. Use it when you override one subcomponent of an atom and need the primitive's components or types (`DialogPrimitive.Title.Props`), without a direct dependency on `@base-ui/react`.

```tsx
import { DialogPrimitive } from "@vendure-io/ui/lib/base-ui";
```

`@vendure-io/ui` 2.0 requires `@base-ui/react` `^1.8.0`. If your app also depends on `@base-ui/react` directly, set it to `^1.8.0` too. Then the package manager installs one copy, and the primitive types match the types that the atoms use.

## Hooks

### `useScrolled()`

A ref for a scroll container of your own. It sets `data-scrolled` on the element while its content is scrolled away from the top. A sticky header inside takes `in-data-scrolled:shadow-scrolled`: a 1px rule in the `input` colour, as under the log viewer header in the v3 look. Give the header a background and `z-10` so rows pass under it.

```tsx
import { useScrolled } from "@vendure-io/ui/hooks/use-scrolled";

function Log({ lines }: { lines: string[] }) {
  const scrolled = useScrolled<HTMLDivElement>();
  return (
    <div ref={scrolled} tabIndex={0} role="region" aria-label="Server log" className="h-72 overflow-y-auto">
      <div className="bg-card sticky top-0 z-10 in-data-scrolled:shadow-scrolled">Message</div>
      {lines.map((line) => <div key={line}>{line}</div>)}
    </div>
  );
}
```

### `useCopy()`

Writes text to the clipboard and returns a `copied` flag that stays `true` for `timeout` ms (default 2000). `copy()` resolves `true` on success and `false` on failure. It never throws and never shows a toast.

```tsx
import { useCopy } from "@vendure-io/ui/hooks/use-copy";

function CopyOrderCode({ code }: { code: string }) {
  const { copied, copy } = useCopy();
  return <button onClick={() => copy(code)}>{copied ? "Copied" : "Copy"}</button>;
}
```

The copy molecules (`CopyableText`, `CopyButton`, `IdChip`, `AnonymizedToken`, `CodeBlock`) already use it. To show a toast after a copy, pass `onCopied` and `onCopyError` to the molecule, or mount `CopyFeedbackProvider` once in a client component. The provider is the only option when the copy surface renders from a React Server Component, which cannot pass function props:

```tsx
"use client";
import { CopyFeedbackProvider } from "@vendure-io/ui/components/molecules/copy-feedback-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CopyFeedbackProvider onCopied={() => toast("Copied")} onCopyError={() => toast.error("Copy failed")}>
      {children}
    </CopyFeedbackProvider>
  );
}
```

### `useIsApplePlatform()`

Returns `true` on macOS and iOS, so a shortcut label can show ⌘ there and Ctrl elsewhere. It returns `false` on the server and in the first hydration render, then the client value.

```tsx
import { useIsApplePlatform } from "@vendure-io/ui/hooks/use-apple-platform";

const mod = useIsApplePlatform() ? "⌘" : "Ctrl";
```

### `useIsMobile()`

Responsive hook that returns `true` when the viewport is mobile-sized:

```tsx
import { useIsMobile } from "@vendure-io/ui/hooks/use-mobile";

function MyComponent() {
  const isMobile = useIsMobile();
  return isMobile ? <MobileView /> : <DesktopView />;
}
```

## Icons

Components use [lucide-react](https://lucide.dev/) for icons. It ships as a dependency of `@vendure-io/ui`, so you can import icons directly:

```tsx
import { Search, ChevronDown, X } from "lucide-react";
```

## Usage Examples

### Button

```tsx
import { Button } from "@vendure-io/ui/components/atoms/button";

<Button variant="default">Save</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="destructive">Delete</Button>
<Button variant="destructive-outline">Tear down…</Button>
<Button variant="outline">Edit</Button>
<Button variant="ghost">More</Button>
```

Button's `default` variant uses the neutral `primary` slot, not Vendure blue. Use it for the single primary action of a view — **one primary per view**: everything else should be `secondary`, `outline`, or `ghost`. For a deliberate identity moment, use `variant="brand"`.

Destructive actions come in two weights. On the page, use the quiet `variant="destructive-outline"`: the outline button with a red label and icon, and a red tint on hover and press. A danger zone that is always on screen stays calm, and a disabled one does not read as an alarm. In the confirm, use the solid `variant="destructive"`: it is the press that does the damage.

A disabled button that must say why takes `disabled` with `focusableWhenDisabled` and a Tooltip that gives the reason. Base UI then renders `aria-disabled="true"` instead of the native attribute: the button keeps its tab stop and the pointer, so the tooltip opens, and it ignores the click and every key but Tab. It looks like a native disabled button in every variant: half opacity, no shadow, a not-allowed cursor, no hover or press change. A raw `aria-disabled="true"` gets the same look; ignoring the click is then up to you. Use plain `disabled` when the page already shows why.

A Button that goes to a page is a link, not a button. Render it with the element you navigate with: `<Button render={<a href="/billing" />}>` or `<Button render={<Link to="/billing" />}>`. It keeps the link role, so a screen reader says "link", and it takes the whole button look. Button finds the link from the element you pass (an `<a>`, or an element with `href` or `to`); there is no extra prop. A render function hides the link from Button: pass the element. A disabled link (`disabled`) has `role="link"` and `aria-disabled="true"`, follows nothing and leaves the tab order; add `focusableWhenDisabled` to keep the tab stop for a Tooltip that says why. Do not call `buttonVariants()` on your own `<a>` or `<Link>`: it paints the look but none of the disabled handling, and `buttonVariants()` stays exported only for the parts that style something else as a button (a calendar cell, a toast action).

The small icon sizes `icon-xs` (24px) and `icon-sm` (28px) have a 40 × 40px click area around the icon. It is an invisible `::before`, so the button keeps its visible size. Next to another control the area keeps the button's own width, so neighbours never share a point. Inside an InputGroup and in the copy chips it is off. Do not give these buttons a `::before` of your own. Keep a positioned scroll container at least 8px from such a button, or the area adds to the scroll width.

### Badge

```tsx
import { Badge } from "@vendure-io/ui/components/atoms/badge";

<Badge>Neutral</Badge>
<Badge variant="primary">Primary</Badge>
<Badge variant="brand">Brand</Badge>
<Badge variant="destructive">Destructive</Badge>
<Badge variant="outline">Outline</Badge>
```

> **Breaking change in ui v2:** Badge's `default` variant is neutral (neutral-subtle), not solid brand. Solid brand is an explicit opt-in via `variant="brand"` and follows the same one-primary-per-view rule as Button. The `secondary` variant was removed — it was visually identical to the new neutral default; migrate `variant="secondary"` to no variant. State colors belong to `StatusBadge` and its tones, not to Badge variants.

### CountBadge

A small count on a control: unread notifications or alerts on an icon button, the number of active filters in a button.

```tsx
import { CountBadge } from "@vendure-io/ui/components/molecules/count-badge";

// On an icon button: the corner placement. The button needs `relative`.
<Button variant="ghost" size="icon" className="relative">
  <BellIcon />
  <span className="sr-only">Notifications,</span>
  <CountBadge count={unread} placement="corner" label={`${unread} unread`} />
</Button>

// In a button label: inline (the default). The words beside it name the count.
<Button variant="outline" size="sm">
  <FilterIcon data-icon="inline-start" />
  Active filters
  <CountBadge count={filters.length} />
</Button>
```

- `count`: nothing renders at 0, below 0 or for a non-finite value.
- `max` (default 99): above it the badge reads `99+`.
- `tone`: any shared tone, or `brand`. `neutral` (default, the `primary` ink) for unread items and filters; `warning` or `critical` (the `destructive` slots) when the count reports problems. A `maxTone()` result passes in as it is. `brand` is a rare opt-in (accent rationing).
- `placement`: `inline` (20px, `text-xs`) or `corner` (16px, `text-2xs`, on the top end corner, with a ring in the page background; its start edge sits at the middle of the button, so "99+" grows away from the icon).
- `label`: what the count means to a screen reader, with the real number ("120 unread"). The visible number is then hidden from it. Leave it out where the text beside the count names it. An `aria-label` on the button replaces the button's content, so in that case put the count in the `aria-label` instead.

A count in running text or a table cell stays on `Badge`.

### StatusBadge and domain states

State words render through `StatusBadge`, not a `Badge` with local color
classes. The consumer owns the domain meaning; the design system owns how each
tone looks:

```tsx
import { StatusBadge } from "@vendure-io/ui/components/molecules/status-badge";
import { defineStateEntries } from "@vendure-io/ui/lib/state-dictionary";

type DeploymentState = "QUEUED" | "DEPLOYING" | "RUNNING" | "FAILED";

const deploymentStates = defineStateEntries<DeploymentState>({
  QUEUED: { tone: "neutral", defaultLabel: "Queued" },
  DEPLOYING: { tone: "progress", defaultLabel: "Deploying" },
  RUNNING: { tone: "success", defaultLabel: "Running" },
  FAILED: { tone: "critical", defaultLabel: "Failed" },
});

<StatusBadge
  tone={deploymentStates.toneFor(deployment.status)}
>
  {deploymentStates.labelFor(deployment.status)}
</StatusBadge>;
```

Do not attach ramp colors to states. Unknown wire values deliberately fall back
to neutral and warn once in development. `labelFor` then shows the state name in
sentence case words: `ValidatingCustomer` reads "Validating customer".

An entry can carry an `icon` when its shape says more than the tone's own icon.
`iconFor` returns it, or `undefined` for the tone's icon:

```tsx
const orderStates = defineStateEntries<OrderState>({
  Shipped: { tone: "neutral", defaultLabel: "Shipped", icon: <TruckIcon /> },
  Delivered: { tone: "success", defaultLabel: "Delivered" },
  // …
});

<StatusBadge
  appearance="icon"
  tone={orderStates.toneFor(order.state)}
  icon={orderStates.iconFor(order.state)}
>
  {orderStates.labelFor(order.state)}
</StatusBadge>;
```

`StatusBadge` renders as a chip by default, with the tone's own icon in front
of the label (`progress` spins while work runs). A status that every row of a table shows uses
`appearance="icon"`: the tone icon with no box and a neutral label. Use
`appearance="dot"` only where no word fits (the label stays as screen-reader
text). `size="lg"` is the 28px chip for a page header.

In a table, a chip marks only the exception: use one where the normal state is
far more common and shows nothing (a disabled product in a products list).
Never use plain coloured text for a status, and never put a chip in the first
or the last column.

In the icon-and-label form the icon keeps its tone colour for every state,
green for success included. The label stays neutral. Give each group of
states its own icon shape (pass `icon` for a state whose shape says more), so
the column reads without colour.

`progress` and its spinner are only for work that runs right now and ends in
seconds or minutes: a build, a deploy. A state that lasts hours or days, such
as a shipped order, gets a still icon and a neutral tone:

```tsx
<StatusBadge appearance="icon" tone="neutral" icon={<TruckIcon />}>
  Shipped
</StatusBadge>
```

Pending, waiting on the system or another person, is `progress` with no icon:
blue, and nothing spins. Running is blue with the spinner.
`commonStates.pending` declares `icon: false`, so
`icon={commonStates.iconFor(state)}` is all a consumer passes:

```tsx
<StatusBadge tone="progress" icon={commonStates.iconFor("pending")}>Pending</StatusBadge>; // blue, no icon
<StatusBadge tone="progress">Running</StatusBadge>; // blue, spinner
```

`LiveIndicator` is the mark for a state that stays on: a live log stream, a
service that runs right now. It is a 7px tone dot (success by default) with a
soft ring that grows out of it and fades every 2.4s. Under reduced motion only
the dot shows. The `progress` spinner stays for work that ends; the dot means
"live":

```tsx
import { LiveIndicator } from "@vendure-io/ui/components/molecules/live-indicator";

<LiveIndicator>Streaming</LiveIndicator>; // a visible label; the dot is hidden from screen readers
<LiveIndicator label="Live" />; // the dot alone, with screen-reader text
<LiveIndicator tone="info" pulse={false}>Streaming</LiveIndicator>; // still, beside a spinner
```

Leave out both `label` and `children` when the text next to the indicator
already says the same: the indicator is then hidden from assistive technology.

`detail` adds a second line under the label of `appearance="icon"`, with the
one time that matters for the state. In a `DataTable` the row stays 48px, the same as a one-line row.

```tsx
<StatusBadge appearance="icon" tone="progress" detail={<ElapsedTime from={deployment.startedAt} tooltip />}>
  Building
</StatusBadge>;
<StatusBadge
  appearance="icon"
  tone="success"
  detail={<RelativeTime value={deployment.finishedAt} from={deployment.startedAt} />}
>
  Ready
</StatusBadge>;
<StatusBadge
  appearance="icon"
  tone="warning"
  detail={<>for <RelativeTime value={deployment.degradedSince} display="duration" /></>}
>
  Degraded
</StatusBadge>;
```

`ElapsedTime` counts up every second with tabular digits, and stops while it is
off screen or the tab is hidden. It writes the count in the locale of the
`FormatProvider` (`1m 15s` in English, `1 Min., 15 Sek.` in German), with the
smaller unit zero-padded so the width holds while it counts. With `tooltip`, its tooltip shows when the
count started. `RelativeTime` with `from` shows the range and how long it
took; with `display="duration"` it says how long a state has lasted
(`13 days`), in the reader's locale and with the same unit steps as
`2 minutes ago`. The words around it (`for`) are yours, so they are translated
with the rest of the page. Pass content to `tooltip` on either to show
something else. Don't wrap them in a `Tooltip`.

Under the label each time is a tab stop, and its tooltip opens at the end of
the status block, centred on it. It covers only the cells after the status in
its own row, so the label, the time and the rows above and below stay readable.

- `icon={<Icon />}` replaces the tone icon with a more exact shape. Never put
  an icon in `children`.
- `dot` shows a dot in place of the icon, for a group of chips that is not a
  column.
- `icon={false}` or `icon={null}` shows no icon, for an inline chip whose label
  already names the tone, and for pending: `progress` with `icon={false}` is
  blue with no spinner. `dot` keeps the dot, and `appearance="icon"` always
  shows a marker (the tone icon, or a still dot for pending). A `bare` pending
  badge shows the same dot in the icon's slot.
- To explain a state on hover, render the badge as the tooltip trigger:
  `<TooltipTrigger render={<StatusBadge tone="warning">Degraded</StatusBadge>} />`.
  The badge becomes a tab stop with the focus ring, and a chip takes the hover
  fill.

### Illustrations

Each illustration is its own file under `illustrations/*`. Pass one as
`illustration` to `EmptyState` or `ErrorState`. Without it, `EmptyState` shows
`EmptyCollectionIllustration` and `ErrorState` shows `ErrorIllustration`.

```tsx
import { EmptyState } from "@vendure-io/ui/components/molecules/state-views/empty-state";
import { NoInvoicesIllustration } from "@vendure-io/ui/components/molecules/illustrations/no-invoices";

<EmptyState
  illustration={<NoInvoicesIllustration />}
  title="No invoices yet"
  description="Invoices appear here after the first billing period."
/>;
```

Every illustration takes `className` and `size` (width in px, default 160; the
height keeps the 4:3 ratio). Use one illustration for the whole empty or error
region: a whole page or a whole list. Inside a card, a secondary panel or a
side column, use the `sm` size with an icon instead. It shows a faint 28px
icon above the title and no illustration:

```tsx
import { KeyRoundIcon } from "lucide-react";

<EmptyState
  size="sm"
  icon={<KeyRoundIcon />}
  title="No emergency boot token was issued for this project."
/>;
```

| Illustration | Use it for | Not for |
| --- | --- | --- |
| `NoResultsIllustration` | A search or filter matched nothing | A list that is empty before any filter |
| `EmptyCollectionIllustration` | Nothing exists yet, when no scenario illustration fits | A list that has a scenario illustration below |
| `NoOrdersIllustration` | No orders yet | Orders filtered to zero (`NoResults`) |
| `NoProductsIllustration` | An empty catalog: products, variants, collection contents | Promotions (`NoPromotions`) |
| `NoPromotionsIllustration` | No promotions, discounts or coupon codes | An empty catalog (`NoProducts`) |
| `NoCustomersIllustration` | No customers in a list or customer group | Team members (`NoMembers`) |
| `NoProjectsIllustration` | An empty project list, for example all archived | The first "create your first project" moment (`FirstRun`) |
| `FirstRunIllustration` | A feature that has never been set up | An ordinary empty list |
| `EmptyMediaIllustration` | An empty media or asset library | A drop target (`UploadDropzone`) |
| `UploadDropzoneIllustration` | An empty drag-and-drop upload target | An empty media library (`EmptyMedia`) |
| `NoMembersIllustration` | No team members or administrators | Customers (`NoCustomers`) |
| `NoKeysIllustration` | No API keys or access tokens | A permission failure (`AccessDenied`) |
| `NoDocumentsIllustration` | No licenses or certificates issued | Invoices (`NoInvoices`) |
| `NoInvoicesIllustration` | No invoices or receipts | A failed payment (`PaymentFailed`) |
| `NoSubscriptionIllustration` | No plan or subscription | A trial that ended (`Expired`) |
| `NoPluginsIllustration` | No plugins, extensions or packages installed | No plan that grants packages (`NoSubscription`) |
| `NoActivityIllustration` | An empty audit log, history or timeline | Output from a running process (`NoLogs`) |
| `NoLogsIllustration` | An empty log stream | An activity history (`NoActivity`) |
| `NoNotificationsIllustration` | No new notifications or alerts | A finished task (`Success`) |
| `NoDeploymentsIllustration` | An environment never deployed or bound to a runtime | A failed deploy (`Error`) |
| `EmptyDatabaseIllustration` | No database or backups | A generic empty list (`EmptyCollection`) |
| `SuccessIllustration` | A finished task, or a queue with nothing left to do | No new notifications (`NoNotifications`) |
| `PendingApprovalIllustration` | An invitation or account awaiting approval | A request that expired (`Expired`) |
| `ExpiredIllustration` | A trial, evaluation, link or sign-in request that ran out of time | A request still waiting (`PendingApproval`) |
| `PaymentFailedIllustration` | A failed charge, past-due invoice or canceled checkout | No plan at all (`NoSubscription`) |
| `ErrorIllustration` | A generic failure (the `ErrorState` default) | Network loss, 404 or 403 |
| `NotFoundIllustration` | A 404 or missing resource, with a "Go back" action | A search with no matches (`NoResults`) |
| `AccessDeniedIllustration` | A 403 or permission failure, with a "Go back" action | Access awaiting approval (`PendingApproval`) |
| `OfflineIllustration` | A network or connectivity failure | A server-side failure (`Error`) |

### Dialog

Use `Dialog` for a reversible task or supporting content that temporarily needs
focus. Use `ConfirmDialog` for a consequential action that the user must
explicitly confirm.

```tsx
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@vendure-io/ui/components/atoms/dialog";
import { Button } from "@vendure-io/ui/components/atoms/button";

<Dialog>
  <DialogTrigger render={<Button variant="outline" />}>Edit customer</DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Edit customer</DialogTitle>
      <DialogDescription>Update the customer-facing details.</DialogDescription>
    </DialogHeader>
    {/* Form fields */}
    <DialogFooter>
      <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
      <Button>Save changes</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

A dialog with a `DialogFooter` or a `DialogClose` has no ✕. Cancel, Escape and
a click on the backdrop close it. A dialog with neither shows the ✕ on its own,
so it always has a visible way to close. `showCloseButton` on `DialogContent`
wins over both: `true` adds the ✕, `false` leaves it out. `DialogTitle` takes an `icon`, drawn at 18px before the title in
the foreground at 60%, and a `tone` to colour it for a state.

The ✕'s accessible name and the text of `DialogFooter`'s `showCloseButton`
button are "Close". Translate them with `closeLabel` on `DialogContent` and on
`DialogFooter`, or once for the app with `messages.dialog.close`.
`SheetContent` takes `closeLabel` too (`messages.sheet.close`). The prop wins
over `messages`.

A dialog is at most the viewport height less 1rem above and below. A taller
dialog scrolls inside: `DialogHeader` sticks to the top and `DialogFooter` to
the bottom, so the title, the ✕ and the actions stay in view. They stick also
when they sit inside a `<form>` that wraps the fields. Do not add a
`max-h-[90vh] overflow-y-auto` cap of your own. `AlertDialog` (and so
`ConfirmDialog`) and `Sheet` work the same way with their header and footer.

A field that gets focus, by Tab, by a script or by form validation, scrolls
fully into view, clear of the pinned header and footer. The header and the
footer measure their own height, so this holds when the title wraps or the
footer buttons stack. It needs the `DialogHeader` and `DialogFooter`
components (or the `AlertDialog` and `Sheet` ones). A header or footer of your
own `div` does not get it.

The padding of `DialogContent` and `AlertDialogContent` is the
`--dialog-padding` variable, 20px by default. The pinned header and footer
reach over that padding, so they span the full width of the dialog. For a
dialog with another padding, set the variable:

```tsx
{/* No padding: the header, the body and the footer set their own. */}
<DialogContent className="[--dialog-padding:0px]">
  <DialogHeader className="px-6 pt-6">…</DialogHeader>
  …
  <DialogFooter className="px-6 pb-6">…</DialogFooter>
</DialogContent>

{/* 32px all round. */}
<DialogContent className="[--dialog-padding:--spacing(8)]">…</DialogContent>
```

Only the variable sets the padding. A `p-*` class on `DialogContent` or
`AlertDialogContent` changes the padding but not the variable, so the header
and footer no longer line up with the dialog's edges.
`SheetContent` has no padding of its own. Its header and footer bring their
own 16px; pad the body, not `SheetContent`.

```tsx
import { ConfirmDialog } from "@vendure-io/ui/components/molecules/confirm-dialog";

<ConfirmDialog
  title="Delete channel?"
  description="Products assigned only to this channel will become unavailable."
  confirmLabel="Delete channel"
  variant="destructive"
  onConfirm={deleteChannel}
>
  <Button variant="destructive">Delete channel</Button>
</ConfirmDialog>
```

`ConfirmDialog` has three variants. Pick by what the confirm costs:

- `default`: a consequential action the user means to take, such as publishing. Confirm is the filled primary and takes the focus, so Enter confirms.
- `caution`: a costly action that is not a loss, such as deploying after a failed check. Cancel takes the focus and Confirm is an outline button, so the dialog points one way.
- `destructive`: a loss. Cancel takes the focus and Confirm is solid red.

While an async `onConfirm` runs, the spinner announces "Loading". Translate it with `loadingLabel`, or once for the app with `messages.confirmDialog.loading`. SecretValue works the same way (`loadingLabel`, `messages.secretValue.loading`).

### Card

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@vendure-io/ui/components/atoms/card";

<Card>
  <CardHeader>
    <CardTitle>Order Summary</CardTitle>
    <CardDescription>Review your order details</CardDescription>
  </CardHeader>
  <CardContent>
    <p>3 items in your cart</p>
  </CardContent>
</Card>
```

For a card that opens as a whole (a project in a grid of projects), put a `CardLink` in the `CardTitle` around the title text. Its click area stretches over the card, so a click anywhere opens it, and the card has one tab stop named by the title. With a `CardLink` inside, the card takes the shared interactive look (`interactiveCardVariants({ target: "link" })` from `components/molecules/interactive-card`, the look ChoiceCard uses): the border darkens on hover, the card presses, and keyboard focus draws the 2px ring at a 2px offset around the card. `CardLink` renders a button for an `onClick` (a card that opens a dialog); pass `render={<a href="…" />}` or a router link element to open a page. Other controls in the card, such as a "…" menu in `CardAction`, keep their own click and tab stop; another element that must stay hoverable takes `data-card-control`. A card the user picks as a value is a `ChoiceCard`; a list of items that each open a page is a `ListRow` with a `ListRowLink`.

```tsx
<Card>
  <CardHeader>
    <CardTitle>
      <CardLink render={<Link to="/projects/storefront" />}>Storefront</CardLink>
    </CardTitle>
    <CardDescription>Production · eu-west-1</CardDescription>
    <CardAction>
      <DropdownMenu>…</DropdownMenu>
    </CardAction>
  </CardHeader>
</Card>
```

For a card whose body is a list, put a `CardCount` in the title and the rows in `CardRows`. The count is muted; give it `tone="critical"` for failures or `tone="warning"` for rows that wait on the user, and the card stays neutral. Each `CardRow` draws its own top border and runs edge to edge, so the header needs no `border-b`. A `CardFooter` after the rows carries `border-t`.

```tsx
<Card>
  <CardHeader>
    <CardTitle>
      Deployments <CardCount>3</CardCount>
    </CardTitle>
    <CardAction>
      <Button variant="outline" size="sm">View all</Button>
    </CardAction>
  </CardHeader>
  <CardRows>
    <CardRow>Add the gift card checkout step</CardRow>
    <CardRow>Fix the tax zone fallback</CardRow>
  </CardRows>
</Card>
```

`variant="accent"` marks the one card that holds the live subject of the page, such as the deployment that is building: a border tinted toward the brand and a faint brand wash that fades out down the card. Use it on at most one card per view. Show state inside it with `StatusBadge appearance="bare"`, not a chip.

```tsx
<Card variant="accent">
  <CardHeader>
    <CardTitle>Current deployment</CardTitle>
    <CardAction>
      <StatusBadge tone="progress" appearance="bare">Building</StatusBadge>
    </CardAction>
  </CardHeader>
</Card>
```

### StatCard

`value` is pre-formatted content (`<Money>`, a string). Leave it `undefined` while it is not known yet: the label, icon and description show, and the value draws a skeleton of its own height, so the card does not move when the value arrives, and screen readers hear "Loading value" (`messages.statCard.loading` or `loadingLabel`). `null` means there is no value and shows `fallback` ("—" by default). `0` and `''` are real values. `delta.value` may be `undefined` too: the delta draws a skeleton.

```tsx
import { StatCard } from "@vendure-io/ui/components/molecules/stat-card";

<StatCard
  label="Revenue"
  value={data ? <Money value={data.revenue} /> : undefined}
  delta={{ value: data?.revenueChange }}
  description="vs. previous period"
/>
```

`delta.value` is a percentage change (`-3.2` for −3.2 %). It is shown without its sign, with one decimal, as a percent in the `FormatProvider` locale ("3.2%", "3,2 %"). The arrow and its color carry the direction, and `goodWhen` says which direction is good. A change that rounds to 0.0 has no arrow and a neutral color. `NaN` and `±Infinity` (a change from zero) show "—". For another unit, pass `delta.unit` (`' pp'`): the number is then a plain decimal followed by that unit. Screen readers hear "up" or "down" before the number: set them with `messages.statCard` (`up`, `down`) or the `deltaUpLabel` and `deltaDownLabel` props.

### ArrowLink

`ArrowLink` goes to a page with more of what the user is looking at: "View details", "All deployments". It renders an `<a>`; pass `render` with a router link. It is navigation only: an action is a `Button`.

A card or row that opens the same page drives the link's hover and takes its click. Give the parent `group/arrow-link relative` and the link `after:absolute after:inset-0`:

```tsx
<Card className="group/arrow-link relative">
  <CardContent className="flex items-center justify-between gap-4">
    <span>Add a payment handler to checkout</span>
    <ArrowLink render={<Link to="/payment-handlers" />} className="after:absolute after:inset-0">
      View details
    </ArrowLink>
  </CardContent>
</Card>
```

- The link's `::after` covers the parent, so a click anywhere on it follows the link. Pointing anywhere on it brightens the link and moves its chevron.
- Keep the link itself unpositioned: a `relative` link becomes the containing block of its `::after`, which then shrinks to the link.
- Keyboard focus shows the same emphasis as hover, with the focus ring 2px outside the link.

### TextLink

`TextLink` is a link inside running text, or a small standalone link. It renders an `<a>`; pass `render` with a router link. It keeps the link role.

```tsx
<p className="text-sm">
  To capture payments at checkout, change the capture setting of your{' '}
  <TextLink render={<Link to="/payment-handlers" />}>payment handlers</TextLink>.
</p>
```

- It takes the font size, weight and line height of the text around it, and wraps with it.
- `tone="default"`: link colour, always underlined. Use it in a sentence: the underline marks the link without relying on colour.
- `tone="quiet"`: muted, underlined on hover. Use it for a small standalone link next to more important actions, such as "Forgot password?". Not inside a sentence.
- `external`: opens a new tab with `rel="noopener noreferrer"`, ends with an up-right arrow and adds "(opens in a new tab)" for screen readers. Translate the note with `externalLabel`. Your own `target` and `rel` win.
- Keyboard focus draws the focus ring at offset 0, not 2px: an outset ring would touch the next word. The underline is hidden while the ring shows.

Which link to use:

| Part | Use for |
| --- | --- |
| `TextLink` | A link inside a sentence, a description or a form hint; a small standalone link. |
| `ArrowLink` | More of the same subject, at the end of a panel head, card or notice. |
| `Button` | An action: it changes data or opens a dialog. Do not force `variant="link"` to `h-auto p-0` to draw a link in text. |

### Loading skeletons

`LoadingState` is the one live region of a loading region: it announces "Loading…" once. It shows nothing for its first 150 ms (`delay`), while it holds its space, so a fast load never flashes a placeholder. `delay={0}` shows it at once.

Pass skeleton parts as children, laid out like the loaded page. Each part is as tall as the component it stands for, so content fills in place. The parts are `aria-hidden`.

| Part | Stands for |
| --- | --- |
| `SkeletonPageHeader` (`description`, `actions`) | `PageHeader` |
| `SkeletonCard` (`description`, `action`, `lines`, or children for the body) | `Card` |
| `SkeletonListRow` (`leading="icon" \| "avatar" \| "none"`, `meta`, `action`) | `ListRow` |
| `SkeletonField` | `Field` with an `Input` |
| `SkeletonFact` | `DescriptionListItem` |
| `SkeletonLine` | one line of text: size it with the text utility of the text (`text-xs`, `text-style-page-title`) and a width. It is a `<span>`, so it can stand in for a value inside a paragraph with `inline-flex` |

```tsx
import { LoadingState } from "@vendure-io/ui/components/molecules/state-views/loading-state";
import {
  SkeletonCard,
  SkeletonFact,
  SkeletonPageHeader,
} from "@vendure-io/ui/components/molecules/state-views/skeleton-parts";

<LoadingState className="gap-6">
  <SkeletonPageHeader actions={2} />
  <SkeletonCard>
    <SkeletonFact />
    <SkeletonFact />
  </SkeletonCard>
</LoadingState>
```

Without children, `LoadingState` draws `rows` full-width bars, as before. Use the bars only where no part fits the shape.

### DataTable parts

`DataTable` already draws its header, filters, pagination and column headers. Import these parts only when you build a list page around your own table. Each one is public:

- `data-table/list-header`: `ListHeader` stacks the page header, the control row (`ListHeaderControls`) and the applied-filter chips (`ListHeaderChips`). The three are layout only.
- `data-table/table-pagination`: `TablePagination` shows the item range, the page size and the previous and next buttons. It takes `page`, `pageSize` and `totalItems`, and `getPageHref` makes the buttons links.
- `data-table/data-table-filters`: `DataTableAddFilter` (the "Add filter" menu) and `DataTableAppliedFilters` (one chip per applied filter) read and write the column filters of a TanStack `table`.
- `data-table/data-table-column-header`: `DataTableColumnHeader` is a sortable column title for a TanStack `column`. `align="end"` lines it up with end-aligned cells.

Every other file in `data-table/` is internal, and an import of it fails to resolve.

### DataTable loading rows

Until the first load finishes, pass `rows={undefined}` (and, in server pagination, `totalItems: null` or `undefined`). DataTable then renders skeleton rows: one full page (`pageSize`) with pagination, else `skeletonRowCount` (default 10). With `expectedTotal` (the list's total from an earlier visit, for example from `useRememberedListTotal`), it draws only the rows the current page will have. `rows={[]}` is a loaded empty list: it shows the empty state, also while `isLoading` is set. Never pass `[]` or `0` for "not loaded yet". Each cell gets one `DataTableSkeletonLine`, a placeholder exactly one text line tall, so columns of one-line cells (text, Money) need nothing. When a column's cells are taller than one line, pass `skeletonCells` for that column so the loading rows keep the loaded row height. Stack one `DataTableSkeletonLine` per text line, sized like the text it stands in for:

```tsx
import {
  DataTable,
  DataTableSkeletonLine,
} from "@vendure-io/ui/components/molecules/data-table/data-table";

<DataTable
  rows={data?.items}
  columns={columns}
  isLoading={isFetching}
  skeletonCells={{
    // A title over a muted text-xs sub-line.
    customer: (
      <div className="flex flex-col">
        <DataTableSkeletonLine className="w-36" />
        <DataTableSkeletonLine className="w-20 text-xs" />
      </div>
    ),
  }}
/>
```

- Keys are column ids: the column's `id`, else its `accessorKey` with `.` replaced by `_` (`customer.name` becomes `customer_name`). Keys that match no column log a warning in development.
- A missing or `undefined` entry renders the default line. `null` renders an empty cell.
- The generated actions column (key `actions`) defaults to an icon-button-sized block and can be overridden. The generated select cell is always empty, because its checkbox is hidden until hover.

### DataTable bulk actions

`bulkActions` renders the bar that replaces the controls while rows are selected. It takes the controls row's height; a table without a controls row shows it over the column header row. The table does not move either way, so keep the bar to one line of controls no taller than `h-8`. Its context describes the selection:

```tsx
<DataTable
  rowSelection={{ value: selection, onValueChange: setSelection }}
  bulkActions={({ selectedCount, selectedRowIds, missingRowIds, selection, clearSelection }) => (
    <>
      <span>{selectedCount} selected</span>
      <Button onClick={() => archive(selectedRowIds)}>Archive</Button>
    </>
  )}
/>
```

- `selectedRowIds` is the id of every selected row, on this page, on other pages and restored from storage. Act on these. `selectedCount` is their count: show it as the count in the bar.
- `selection` holds the row objects the table has loaded. Use it to display rows. It can be shorter than `selectedRowIds`: the selection spans pages, it can be restored before its rows load, and a stored id can name a row that no longer exists.
- `missingRowIds` are the ids with no row object in `selection`. Empty means `selection` has every row. When it is not empty, an action that needs row data loads those rows or tells the user. It does not run on fewer rows than `selectedCount` says.

### DataTable selection storage

`selectionStorageKey` keeps the row selection in session storage, so it survives a reload and a visit to another page in the same tab. It needs `rowSelection`.

```tsx
<DataTable
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
  selectionStorageKey={`${route}:${channelId}`}
  rowSelection={{ value: selection, onValueChange: setSelection }}
/>
```

- On its first load the table restores the stored ids and reports them through `rowSelection.onValueChange`. A controlled consumer takes them there. Nothing stored leaves the selection as you set it.
- Every change is stored, with the ids of rows on other pages: a selection can span pages. An empty selection removes the entry.
- A new key switches to the selection stored under it, or to none. Nothing from the old key carries over, and the switch itself stores nothing.
- No navigation and no request. Blocked or full storage is ignored: the selection then lasts until the table unmounts.
- Put the list and anything that scopes its rows in the key: the route, and a channel or project. Two lists with the same key share one selection.
- See "DataTable bulk actions" for what an action receives when the selection spans pages.
- Without the prop nothing changes.

### DataTable custom rows

`renderRow` replaces the row the table renders. Select all and clear all ripple down the rows, each row starting a little after the one above, and a row you render yourself joins that ripple when it takes `ctx.ripple`:

```tsx
<DataTable
  rows={rows}
  columns={columns}
  renderRow={(row, { ripple, cellProps, selectProps }) => (
    <SortableRow
      {...selectProps}
      row={row}
      className={cn("group/row", ripple.className)}
      style={{ ...ripple.style, transform, transition }}
      cellProps={cellProps}
    />
  )}
/>
```

Inside the row, each cell takes its attributes from the table:

```tsx
{row.getVisibleCells().map((cell) => (
  <TableCell key={cell.id} {...cellProps(cell.column.id)}>
    {flexRender(cell.column.columnDef.cell, cell.getContext())}
  </TableCell>
))}
```

- `ctx.ripple.className` goes into your row's `className`. `ctx.ripple.style` is spread before your own `style`. It holds only the custom properties `--ripple-at` and `--ripple-span`, so an inline `transform`, `transition` or `opacity` (a drag) never collides with it.
- Set `data-state="selected"` on the row while it is selected, as the built-in rows do. The row must be a `TableRow` (or carry its classes) so the selection bar exists.
- `ctx.cellProps(columnId)` returns what a built-in cell of that column carries: `className` (the zero-width select cell `relative w-0 p-0 pl-0!`, the leading cell's checkbox gutter, the content inset), `style` (the column indent) and the `data-column-id` and `data-content-inset-cell` attributes. Spread it on the `TableCell`, and merge your own classes with `cn`. Do not copy the classes: when the table changes them, your rows follow.
- `ctx.selectProps` gives the row click-to-select: spread it on the `<tr>`, before your own handlers. While rows are selected a click on the row then selects it, a click on the name opens the item, Shift+click extends the selection and row controls keep their own action, as on a built-in row. A press that starts on a row control (a drag handle with `role="button"`, or `data-table-row-control`) or moves more than 4px before release never selects, so a drag never does. Without it, the row's link keeps covering the row while rows are selected.
- A row that ignores `ctx.ripple` still works. It changes at once, while the rows around it ripple.
- Returning `ctx.defaultRow` needs nothing: it already has the ripple. Reduced motion: no ripple.

### DataTable row links

A row that opens a detail page opens it from any point of the row. Wrap the item name in `DataTableRowLink`. It renders an `<a>`; pass `href`, or `render` with a router link:

```tsx
import { Link } from "@tanstack/react-router";
import { DataTableRowLink } from "@vendure-io/ui/components/molecules/data-table/data-table";

const columns: ColumnDef<Variant>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <DataTableRowLink render={<Link to={`./${row.original.id}`} />}>
        {row.original.name}
      </DataTableRowLink>
    ),
  },
  // ...
];
```

- The link's `::after` covers the row. The row has one tab stop, named by the link text, and keyboard focus draws an inset ring around the row.
- A chevron appears at the end of the row while it is hovered or holds keyboard focus. It fades in and slides 3px toward the end; under reduced motion it only fades. Do not add a chevron after the name.
- While rows are selected, a click on the row selects it, and only the name opens the item. The link stops covering the row. Hovering the row shows a small chevron after the name; hovering or focusing the name turns it and the chevron `brand-text` blue, and the chevron moves 2px toward the end. The chevron takes no space, so the name and the column do not move. The name stays a tab stop and a link; Enter opens it, and Shift+click on it extends the selection. `DataTableRowLink` does this itself: it is the one way to mark the cell that opens the item. A row you render through `renderRow` does the same when it spreads `ctx.selectProps`; without it, its link keeps covering the row.
- A link with no visible text (its children are `sr-only`, as when the cell shows the item's code as a copy chip) has no name to click. While rows are selected its target is the chevron at the end of the row: the link covers the row-end chevron slot, the full row height. The chevron shows on row hover and turns `brand-text` blue on the target's hover or focus, and the focus ring goes around the slot. A click anywhere else on the row still selects it.
- Buttons, links, inputs, Tooltip triggers, the select checkbox and the copy chips (`IdChip`, `AnonymizedToken`, `CopyableText`) stay above the link and keep their own action. Mark any other control with `data-table-row-control`.
- When the row's name is also its lookup key (an order code), put the key in the link as `sr-only` text and show it beside the link as `<IdChip reveal="row" truncate="none">`. The row keeps one link named by the key; a click on the chip copies, a click anywhere else opens the item.
- Only the first `DataTableRowLink` of a row stretches. One in a later cell (a variant's Product) is a plain link above it.
- Do not render it as a `Button`: a pressed button scales, which makes it the containing block of its `::after`, and the click misses the link.

## Optional Peer Dependencies

These packages are optional — install them only if you use the features that need them:

| Package            | When needed |
| ------------------ | ----------- |
| `next`             | Next.js framework features |
| `next-themes`      | Dark mode toggle in Next.js (ThemeProvider) |

## Migrating from 2.x to 3.0

### Breaking changes in `@vendure-io/ui`

1. Default, brand, destructive, destructive-outline and outline buttons, button groups and cards sit on the themed `shadow-control`, a 1px lift. Ghost and link buttons stay flat. Remove any shadow you added to these components yourself.
2. `isActive` is `active` on SidebarMenuButton, SidebarMenuSubButton and PaginationLink, as on TabsLink. SidebarMenuSubButton `size` is `'sm' | 'default'` (`md` is `default`), and its `data-size` attribute follows. EmptyState and ErrorState `size` is `'default' | 'sm'` (`compact` is `sm`), and `data-size` on EmptyState follows. There are no aliases.
3. `Skeleton` and `SkeletonLine` render a `<span>` (with `block` and `flex`), not a `<div>`, so a skeleton is valid inside a `<p>` or a `<span>`. Their props are `<span>` props and the ref element is an `HTMLSpanElement`; a ref typed `HTMLDivElement` still compiles. Change a CSS selector such as `div[data-slot=skeleton]` to `[data-slot=skeleton]`. The look does not change.
4. The loading flag is `isLoading` everywhere. Combobox `loading` is `isLoading`. LoadingState `srLabel` is `loadingLabel`. Both texts also read `FormatProvider`'s `messages` (`combobox.loading`, `loadingState.loading`).
5. Alert takes `tone` from the state dictionary, like StatusBadge, instead of `variant`. Rename `variant="info"` and `variant="warning"` to `tone="info"` and `tone="warning"`, `variant="destructive"` to `tone="critical"`, and drop `variant="default"`. Alert also has the `neutral`, `success` and `progress` tones; `progress` spins its icon.
6. `side` on Sidebar is `'start' | 'end'` (default `start`), and on SheetContent it is `'top' | 'bottom' | 'start' | 'end'` (default `end`). `left` and `right` are removed. Nothing moves in left-to-right: the old defaults were `left` for Sidebar and `right` for Sheet. In right-to-left `start` is the right edge, so remove the `dir === 'rtl' ? 'right' : 'left'` branch. The `data-side` attribute on both follows the new values.
7. `PageHeaderBackLink` is gone. Use `PageHeaderBackRow`, with a `PageHeaderBack` in it for the link.
8. An `<svg>` in the `children` of `StatusBadge` or `Alert` no longer replaces the tone icon, and a StatusBadge no longer colours it. Pass the icon as `icon`.
9. A `p-*` or `px-*` class on `DialogContent` or `AlertDialogContent` no longer sets `--dialog-padding`. Set the variable instead: `p-0` becomes `[--dialog-padding:0px]`, `p-8` becomes `[--dialog-padding:--spacing(8)]`.
10. DataTable marks "not loaded yet" in the data, not with `isLoading`:
    - `rows` is `TData[] | undefined`. `undefined` draws the skeleton. `[]` is an empty list and shows the empty state, also while `isLoading` is set. Pass `data?.items`, not `data?.items ?? []`.
    - Server pagination requires `totalItems: number | null | undefined`, the same type as `TablePagination`. `null` and `undefined` both mean "not known" and draw a skeleton range. Pass `data?.totalItems`, not `data?.totalItems ?? 0`. Client pagination (`mode: 'client'`) takes no `totalItems`.
    - With pagination, the skeleton has one row per row of the page (`pageSize`). `skeletonRowCount` only applies without pagination.

### Breaking changes in `@vendure-io/design-tokens`

1. `--overlay` is `var(--surface-raised)` in both themes, not its own colour. An override of `--surface-raised` now also changes `--overlay`, `--popover` and every floating surface.

## Migrating from 1.x to 2.0

`@vendure-io/ui` 2.0 and `@vendure-io/design-tokens` 2.0 ship together. Upgrade both in the same change.

### Breaking changes in `@vendure-io/ui`

1. Export paths moved. `@vendure-io/ui/components/ui/*` is now `@vendure-io/ui/components/atoms/*`, and `@vendure-io/ui/components/custom/*` is now `@vendure-io/ui/components/molecules/*`. The old paths are removed.
2. Badge `default` is neutral subtle, not solid brand. Use `variant="brand"` for solid brand. `variant="secondary"` is removed: delete the prop.
3. Button `default` and every use of the `primary` slot are neutral. Use `variant="brand"` for an identity moment.
4. The look is flat. Primitives have no `shadow-xs` or `shadow-2xs`. Select and dropdown popups size to their content, not to the trigger width.
5. The `react-hook-form` peer dependency is removed.
6. `@vendure-io/design-tokens` is a peer dependency. Install it next to `@vendure-io/ui`.
7. CodeBlock no longer exports `transformCommand`, `processCode` or `matchFileTypeIcon`. The `molecules/code-block/*` files and `molecules/data-table/data-table-helpers` are not exported. StatCard no longer exports `statCardDeltaVariants`.
8. The data-table module exports the TanStack table type as `TableInstance`, not `Table`.
9. `ComboboxFreeText` `loading` is deprecated. Use `isLoading`. Chip `variant` no longer accepts `link` or `ghost`. Chip `removeLabel` is required with `onRemove` and not allowed without it (type only). CodeBlock has no outer margin: add your own.
10. Drawer is built on Base UI, and `vaul` is gone. Replace `asChild` with the `render` prop, and `direction` with `swipeDirection` (`top` is `up`, `bottom` is `down`). See the Drawer note under [Atoms](#atoms).
11. `@vendure-io/ui` requires `@base-ui/react` `^1.8.0` (1.x required `^1.2.0`).

### Migration steps

1. Install `@vendure-io/design-tokens@^2.0.0` and `@vendure-io/ui@^2.0.0`.
2. Replace `@vendure-io/ui/components/ui/` with `@vendure-io/ui/components/atoms/` and `@vendure-io/ui/components/custom/` with `@vendure-io/ui/components/molecules/`. A search and replace is enough. For Dashboard extensions, the `@vendure/cli` `dashboard-ui` codemod rewrites the imports.
3. In your Tailwind entry CSS, import `@vendure-io/design-tokens/css/theme` and `@vendure-io/design-tokens/css/fonts`, and add `@source` for `@vendure-io/ui/src` relative to that CSS file. See [Getting Started](./getting-started.md#css-setup).
4. Transpile `@vendure-io/ui`. In Next.js, add it to `transpilePackages`.
5. Find `variant="secondary"` on Badge and remove it. Check every Badge without a variant: it is now neutral.
6. Find code that uses `primary`, `ring` or `accent` to mean Vendure blue. Change it to `brand` where you want the identity color.
7. On Drawer, change `asChild` to `render` and `direction` to `swipeDirection`.
8. If your app depends on `@base-ui/react` directly, set it to `^1.8.0`. If you pinned it to `1.2.0` with an override or resolution, remove that pin.
9. Run `@vendure-io/design-lint` 1.0 (ESLint or Biome) to find raw colors. See [Getting Started](./getting-started.md#lint-for-raw-colors).
10. Update the agent skills: `npx skills update --global vendure-ui vendure-tokens`.

The token value changes (neutral `primary`, the new surface ramp, `--radius`, fonts no longer loaded by `css/theme`) are in [Design Tokens](./design-tokens.md).
