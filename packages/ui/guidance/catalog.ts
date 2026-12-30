import type { GuidanceEntry } from './types.ts';

export const uiGuidance = [
  {
    id: 'action-needed',
    title: 'ActionNeeded',
    summary:
      'Use one ActionNeeded for a list of findings that each wait on someone, such as the setup problems of a store or the alerts of a project.',
    sourceStory: 'action-needed-guidance.stories.tsx',
    components: ['ActionNeeded', 'ActionNeededRow'],
    replaces: [
      {
        pattern: 'Tinted boxes inside a card, one per finding, or a stack of Alerts',
        use: ['ActionNeeded'],
      },
      { pattern: 'A bare "Open" link under each finding', use: ['ActionNeededRow'] },
      { pattern: 'A second "Action needed" header inside a card', use: ['ActionNeeded'] },
    ],
    rules: [
      {
        title: 'Findings that wait on someone',
        body: 'Use ActionNeeded when a page or card lists several problems, each with its own fix: missing setup, a failed payment, a failed deploy. Each finding is one row with a tone icon, a short title, one sentence and one action.',
      },
      {
        title: 'Not for one notice, a status or a task list',
        body: 'One notice is an Alert. A state of one object is a StatusBadge. Steps the user works through in order are a Checklist. A log of past events is not a finding.',
      },
      {
        title: 'The list is the card header',
        body: 'In a Card, render ActionNeeded as the only child: its title is the card title and its header folds the list. Do not add a CardHeader above it or a second "Action needed" row inside it.',
      },
      {
        title: 'Plain rows, not tinted boxes',
        body: 'The rows are plain with a divider between them; tone shows only on the row icon and the folded count badges. Do not put an Alert or a tinted box per finding inside the card.',
      },
      {
        title: 'One action, named for what it does',
        body: 'Give each finding one small action that names the fix, such as "Change password" or "Set up shipping". Not a bare "Open" link and not a second "Dismiss" button: folding the list is how the user puts it away.',
      },
      {
        title: 'Worst first, with stable keys',
        body: 'Pass the findings worst first; the list shows them in the order given. Give each finding a stable `key` and pass a `memoryKey`, so a folded list stays folded and opens again only for a new finding. Pass `countLabel` to translate the count badges.',
      },
    ],
    related: ['alert', 'checklist', 'status-badge'],
  },
  {
    id: 'alert',
    title: 'Alert',
    summary: 'Use one Alert for a page or region notice, toned by its consequence for the viewer.',
    sourceStory: 'alert-guidance.stories.tsx',
    components: ['Alert', 'AlertAction'],
    rules: [
      {
        title: 'Tone follows consequence',
        body: '`warning` means the user must act or a risk exists; `info` is a fact worth noticing with no valence; `critical` is a failure; `success` confirms a result. `progress` and `neutral` complete the six tones of the state dictionary. Tone follows consequence, as in the state dictionary.',
      },
      {
        title: 'Tone is not volume',
        body: 'Never use a tone to make a routine notice louder. A routine notice has no tone: leave out `tone`.',
      },
      {
        title: 'A page notice is one Alert',
        body: 'Set the tone with the Alert `tone` prop. Do not wrap Alert to hand-color its icon or stack several Alerts for one notice.',
      },
      {
        title: 'A toned Alert carries its tone icon',
        body: 'A toned Alert shows its tone icon itself, the same one a StatusBadge of that tone shows, so do not put an icon in `children`. Pass `icon` to replace it and `icon={false}` to show none. The faint tint alone is not enough cue, and the warning tint is never the only cue. `variant` is deprecated: use `tone`, where `destructive` is `critical`.',
      },
      {
        title: 'Actions go in AlertAction',
        body: 'Put buttons in AlertAction with `size="sm"` or `size="xs"`, so they fit the first line of text. Do not place actions in a row under AlertDescription; a narrow Alert moves AlertAction under the text itself.',
      },
      {
        title: 'Several findings are one ActionNeeded list, not a stack of Alerts',
        body: 'When a page or card lists several problems that each wait on the user, such as the setup problems of a store, use ActionNeeded: a header that folds the list (the title, then one count badge per tone while folded) over plain rows with a divider between them, each with a tone icon, a short title, one sentence and one action button named for what it does ("Change password", not "Open"). Do not stack Alerts or put tinted boxes inside a card. Give each finding a stable `key` and pass a `memoryKey`, so a folded list stays folded and opens again only for a new finding.',
      },
    ],
    replaces: [
      { pattern: 'A tinted div with an icon and a message at the top of a page', use: ['Alert'] },
    ],
    choices: [
      { choice: 'default', when: 'A routine notice with no consequence attached.' },
      { choice: 'info', when: 'A fact worth noticing, with no positive or negative valence.' },
      { choice: 'warning', when: 'The user must act, or a risk exists.' },
      { choice: 'destructive', when: 'Something failed.' },
    ],
    related: ['status-badge'],
  },
  {
    id: 'anonymized-token',
    title: 'AnonymizedToken',
    summary: 'Render secret-like values as protected, copyable previews rather than exposed text.',
    sourceStory: 'anonymized-token-guidance.stories.tsx',
    components: ['AnonymizedToken'],
    rules: [
      {
        title: 'Secrets are never plain identifiers',
        body: 'Use AnonymizedToken for credentials and secret-like values; use IdChip only for non-secret identifiers.',
      },
      {
        title: 'Reveal only through deliberate interaction',
        body: 'Keep the preview blurred and truncated at rest, reveal it on hover or focus, and copy the complete value.',
      },
      {
        title: 'Do not render the full value elsewhere',
        body: 'A protected token loses its purpose if the same secret is also present as visible text, a title, or an accessible label.',
      },
      {
        title: 'Value on the client, not loaded on request',
        body: 'Use AnonymizedToken when the full value is already on the client. When the server returns the value only on request, use SecretValue.',
      },
      {
        title: 'A secret that was just issued is IssuedSecret',
        body: 'A new API key, token or initial password is copy-only: use IssuedSecret, which never renders the value. Do not show it as an AnonymizedToken.',
      },
    ],
    related: ['copyable-text', 'id-chip', 'issued-secret', 'secret-value'],
  },
  {
    id: 'app-shell',
    title: 'AppShell',
    summary:
      'Use the shared application anatomy without moving app-owned routing or context into the shell.',
    sourceStory: 'app-shell-guidance.stories.tsx',
    components: [
      'AppShell',
      'AppShellMain',
      'AppShellPage',
      'AppShellSidebar',
      'SearchTrigger',
      'SkipLink',
      'SidebarInset',
    ],
    rules: [
      {
        title: 'The shell owns anatomy',
        body: 'AppShell owns the header, navigation region, main landmark, scroll boundary, and skip-link destination. Prefer AppShellMain as the scroll owner so the viewport-bound shell keeps its header and canvas inset visible; use container ownership only when integrating with an established shell that already owns scrolling.',
      },
      {
        title: 'Compose one main landmark with Sidebar',
        body: 'When using the collapsible Sidebar atom, render SidebarInset as a div and keep AppShellMain as the single focusable main landmark.',
      },
      {
        title: 'The consumer owns application state',
        body: 'Keep routing, navigation data, authentication, permissions, and context switching in the consumer.',
      },
      {
        title: 'Use one shell per application surface',
        body: 'Do not nest AppShells to create local layouts; compose local regions inside the existing main content area.',
      },
      {
        title: 'Search opens the palette from the top bar',
        body: 'Put a SearchTrigger at the end of AppShellHeader when the app has a command palette. It is a button that looks like a field and shows the shortcut; the consumer opens the palette in onClick and binds the same shortcut. Below 768px it shrinks to an icon button. Never put a real search input in the top bar for the palette.',
      },
      {
        title: 'AppShellPage is the page frame',
        body: 'AppShellPage centres the page in AppShellMain, caps its content at 1600px and puts a 16px gutter on every side at every width, the top included; the gutter sits outside the 1600px. The values are the CSS variables --app-shell-page-width and --app-shell-page-gutter. Do not add page padding or a page max width in the app. A narrower column, such as a settings form at max-w-4xl, goes inside the frame and stays left-aligned. A layout with its own page wrapper uses pageFrameClassName.',
      },
      {
        title: 'The routed page enters with AppShellPage',
        body: 'Wrap the routed page in AppShellPage inside AppShellMain, keyed by the pathname, so a new page fades in and rises 6px while the sidebar and the header stay still. A change of search params keeps the key and does not replay it. A layout without AppShell, such as the Dashboard, puts pageEnterClassName on its own wrapper, keyed the same way. A page that switches its content in place, such as the environment switch, reloads in place instead: see the motion tokens.',
      },
      {
        title: 'A crumb that switches siblings is a BreadcrumbMenu',
        body: 'When the user switches the current item between its siblings, such as the environment, make that crumb a BreadcrumbMenu: the current value, a menu of the options with a status dot, and extra items such as "Add environment" in its children. Do not add a list page or a picker inside the page for it. A crumb that only goes up a level stays a BreadcrumbLink. The options, the switch and the route stay in your app.',
      },
      {
        title: 'Compose the shell from its parts',
        body: 'Build the layout from AppShellHeader, AppShellSidebar and AppShellMain. Put a SkipLink first, so keyboard users can jump past the navigation to AppShellMain.',
      },
    ],
    related: ['page-header'],
  },
  {
    id: 'arrow-link',
    title: 'ArrowLink',
    summary:
      'Link to a page with more of what the user is looking at, at the end of the region it extends.',
    sourceStory: 'arrow-link-guidance.stories.tsx',
    components: ['ArrowLink', 'PageHeaderFactLink'],
    rules: [
      {
        title: 'Navigation, never an action',
        body: 'Use ArrowLink to go to more of the same subject: the full list, the detail page, the logs. An action that changes data is a Button.',
      },
      {
        title: 'One per region, at the end',
        body: 'A panel head, card or notice has at most one ArrowLink, at the inline end. The label names the destination in two or three words.',
      },
      {
        title: 'Not inside running text',
        body: 'A link inside a sentence or a form is a TextLink; a chevron there breaks the sentence.',
      },
      {
        title: 'A diagonal arrow means another site',
        body: 'A chevron goes to a page of this app; an up-right arrow leaves it. Use `direction="external"` for a link to another site. A hostname fact in a PageHeader is a PageHeaderFactLink. A Button that opens another site takes a 14px `ArrowUpRight` as its last child, which the Button keeps quieter than the label. Never use the arrow for a page of this app.',
      },
    ],
    related: ['button'],
  },
  {
    id: 'badge',
    title: 'Badge',
    summary: 'Use Badge for static classification or counts, neutral by default.',
    sourceStory: 'badge-guidance.stories.tsx',
    components: ['Badge'],
    rules: [
      {
        title: 'Classification is not state',
        body: 'Use Badge for kind, category, or count. State words that can succeed, fail, or move belong to StatusBadge.',
      },
      {
        title: 'Neutral is the default',
        body: 'Begin with the default Badge and step away only when the meaning requires it.',
      },
      {
        title: 'Brand is an identity opt-in',
        body: 'Use the brand variant only for a deliberate identity label, never to make routine metadata louder.',
      },
      {
        title: 'A count on a control is a CountBadge',
        body: 'A number on an icon button or inside a button (unread notifications, alerts, active filters) is a CountBadge, not a Badge sized by hand. A count in running text or a table cell stays on Badge.',
      },
    ],
    choices: [
      { choice: 'default', when: 'Routine classification and counts.' },
      { choice: 'outline', when: 'A quieter classification on a dense surface.' },
      { choice: 'brand', when: 'A rare identity label that deliberately spends brand.' },
      {
        choice: 'destructive',
        when: 'A destructive classification, not an entity workflow state.',
      },
    ],
    related: ['chip', 'count-badge', 'status-badge'],
  },
  {
    id: 'breadcrumb',
    title: 'Breadcrumb',
    summary:
      'Show where the page sits, and let the user go up a level or switch to a sibling, in the top bar.',
    sourceStory: 'breadcrumb-guidance.stories.tsx',
    components: [
      'Breadcrumb',
      'BreadcrumbLink',
      'BreadcrumbPage',
      'BreadcrumbEllipsis',
      'BreadcrumbMenu',
      'BreadcrumbSearchMenu',
    ],
    rules: [
      {
        title: 'One trail, in the top bar',
        body: 'Render one Breadcrumb in AppShellHeader. Each level above the page is a BreadcrumbLink and the page itself is a BreadcrumbPage. Do not repeat the trail inside the page, and do not put a back link in its place.',
      },
      {
        title: 'Separators come from the component',
        body: 'Put a BreadcrumbSeparator between items. Do not type "/" or "›" between links, and do not draw your own chevrons.',
      },
      {
        title: 'A crumb that switches siblings is a menu',
        body: 'When the user switches the current item between its siblings, such as the project or the environment, make that crumb a BreadcrumbMenu. For a long list with a search field, use BreadcrumbSearchMenu. The options and the route stay in your app.',
      },
      {
        title: 'A long trail folds in the middle',
        body: 'Keep the first and the last two levels, and fold the rest into a BreadcrumbEllipsis.',
      },
    ],
    replaces: [
      { pattern: 'Links joined with "/" or "›" text above the page title', use: ['Breadcrumb'] },
      {
        pattern:
          'A select or popover beside the page title to switch the current project or environment',
        use: ['BreadcrumbMenu', 'BreadcrumbSearchMenu'],
      },
    ],
    related: ['app-shell', 'page-header'],
  },
  {
    id: 'button',
    title: 'Button',
    summary: 'Compose actions as an emphasis ladder with one primary action per view.',
    sourceStory: 'button-guidance.stories.tsx',
    components: ['Button', 'ButtonLabelSwap', 'ButtonGroup', 'TooltipLabelSwap'],
    rules: [
      {
        title: 'One primary action per view',
        body: 'Choose the single most-important action and give it the default filled Button. Step every other action down.',
      },
      {
        title: 'Variant expresses weight, not color preference',
        body: 'Choose variants relative to neighboring actions; do not use filled or destructive styling merely to attract attention.',
      },
      {
        title: 'Destructive means loss',
        body: 'Reserve destructive for irreversible or removing actions. An outward-facing action is not automatically destructive.',
      },
      {
        title: 'Destructive comes in two weights',
        body: 'A destructive action that is on screen at rest, such as a danger zone on a settings page, is `destructive-outline`: the outline button with a red label and a red tint on hover. The solid `destructive` is for the press that does the damage, the confirm in a ConfirmDialog. Do not put a solid red button on a page at rest.',
      },
      {
        title: 'Brand is an identity spend, not a louder primary',
        body: 'Use the brand variant only for a deliberate identity or marketing CTA such as a trial or upgrade entry point. It is off the emphasis ladder; never reach for it to make an in-app primary shinier.',
      },
      {
        title: 'A button that goes to a page is a link',
        body: 'Render it with the element you navigate with: `<Button render={<a href="/billing" />}>` or `<Button render={<Link to="/billing" />}>`. It keeps the link role and takes the whole button look; Button finds the link from the element (an `<a>`, or an element with `href` or `to`), so there is no extra prop. Do not call `buttonVariants()` on your own `<a>` or `<Link>`. A disabled link has `role="link"` and `aria-disabled="true"`, follows nothing and leaves the tab order; add `focusableWhenDisabled` to keep the tab stop for a Tooltip that says why.',
      },
      {
        title: 'A disabled button that must say why keeps its focus',
        body: 'Use `disabled` when the page already shows why the action is off. When the user needs the reason, add `focusableWhenDisabled` and a Tooltip that gives it: the button renders `aria-disabled="true"`, keeps its tab stop and pointer, and ignores the click. It looks like `disabled` in every variant. A raw `aria-disabled="true"` looks the same, but then ignoring the click is up to you.',
      },
      {
        title: 'A label that changes keeps its width',
        body: 'When a button label changes in place, such as Copy to Copied or Save to Saving, wrap the labels in ButtonLabelSwap so the button keeps one width and the label crossfades. A tooltip label that changes uses TooltipLabelSwap. Do not swap the text by hand.',
      },
    ],
    replaces: [
      { pattern: 'A styled `<a>` or `<div onClick>` that looks like a button', use: ['Button'] },
      { pattern: 'Buttons glued together with negative margins', use: ['ButtonGroup'] },
    ],
    choices: [
      { choice: 'default', when: 'The single primary action of the view.' },
      {
        choice: 'brand',
        when: 'A deliberate identity or marketing CTA (start a trial, upgrade to Cloud), never a louder in-app primary.',
      },
      { choice: 'secondary', when: 'A supporting action that still deserves a filled surface.' },
      { choice: 'outline', when: 'The common neutral partner: cancel, back, or dismiss.' },
      { choice: 'ghost', when: 'Tertiary, overflow, or icon actions that should recede.' },
      {
        choice: 'destructive-outline',
        when: 'A destructive action shown at rest on a page, such as a danger zone, or a second way out next to the primary.',
      },
      { choice: 'destructive', when: 'The confirm of an irreversible or removing action.' },
      { choice: 'link', when: 'Inline navigation that should read as text.' },
    ],
    related: ['confirm-dialog', 'page-header'],
  },
  {
    id: 'card-link',
    title: 'CardLink',
    summary:
      'Use a Card with a CardLink when the whole card opens one page or one dialog, such as a project in a grid of projects.',
    sourceStory: 'card-link-guidance.stories.tsx',
    components: ['Card', 'CardLink', 'CardAction', 'CardCount', 'CardTable', 'CardRows'],
    rules: [
      {
        title: 'One link, around the title',
        body: 'Put exactly one CardLink in a card, inside CardTitle around the title text. It stretches over the card, so a click anywhere opens it and the card has one tab stop named by the title. Never wrap the whole card in a link or give the Card an onClick.',
      },
      {
        title: 'A link for a page, a button for a dialog',
        body: 'Pass `render={<a href="…" />}` or a router link element to open a page. Leave `render` out and pass `onClick` when the card opens a dialog: it renders a button.',
      },
      {
        title: 'Controls stay above the link',
        body: 'Buttons, menus, links, Tooltip triggers, IdChip and CopyableText inside the card keep their own click and tab stop. Another element that must stay hoverable takes `data-card-control`. Every action in a card menu is also on the page the card opens.',
      },
      {
        title: 'The look comes with the link',
        body: 'The card takes the shared interactive look when it holds a CardLink: the border darkens on hover, the card presses, and keyboard focus draws the design-system ring around the card. Do not add a hover border, a ring or a cursor of your own. A card without a CardLink stays static.',
      },
      {
        title: 'A table or a list in a card runs edge to edge',
        body: 'Put a table that fills a card in CardTable and a list of rows in CardRows. They cancel the card padding so the dividers reach the card edges. Do not undo the padding with negative margins.',
      },
    ],
    replaces: [{ pattern: 'A card wrapped in `<a>`, or a Card with `onClick`', use: ['CardLink'] }],
    choices: [
      {
        choice: 'CardLink',
        when: 'A few items in a grid that each open a page or a dialog: projects, capabilities, integrations.',
      },
      {
        choice: 'ChoiceCard',
        when: 'The user picks one or more cards from a set as a value in a form. That is a choice, not navigation.',
      },
      {
        choice: 'ListRowLink',
        when: 'A list the user scans, one item per row, each opening a page.',
      },
      {
        choice: 'DataTableRowLink',
        when: 'Rows the user sorts, filters or compares, each opening a page.',
      },
    ],
    related: ['choice-card', 'list-row', 'data-table'],
  },
  {
    id: 'chart',
    title: 'Chart',
    summary: 'Give every shape a chart draws an accessible name, from the config where Chart can.',
    sourceStory: 'chart-guidance.stories.tsx',
    components: ['ChartContainer', 'ChartTooltip', 'ChartLegend', 'ChartStyle'],
    rules: [
      {
        title: 'Every image shape has a name',
        body: 'recharts draws pie slices, radial bars, scatter points, funnel steps, treemap cells and sankey nodes as images. An image without a name fails the accessibility check.',
      },
      {
        title: 'Key colours to the config',
        body: 'Chart names a shape from its `name`, else from the label of the config key in its colour (`var(--color-card)`). Give each series and slice a config entry with a `label`, and use `var(--color-<key>)` for its fill.',
      },
      {
        title: 'Add the value on the shape',
        body: 'Chart does not know the value a shape stands for. Put an `aria-label` such as `Card: 540` on the `Cell` or the shape when the name must carry the value. A name set by the consumer always wins.',
      },
      {
        title: 'A table or text carries the data too',
        body: 'Names label the shapes. They do not replace a table, a legend or a sentence that gives the numbers to someone who cannot see the chart.',
      },
      {
        title: 'Compose from the chart parts',
        body: 'Wrap the recharts chart in ChartContainer with the config, and use ChartTooltip with ChartTooltipContent and ChartLegend with ChartLegendContent. ChartContainer renders ChartStyle for you. Do not style a recharts tooltip or legend by hand.',
      },
    ],
    related: ['stat-card'],
  },
  {
    id: 'checklist',
    title: 'Checklist',
    summary:
      'Show a short set of steps the person completes, with its progress, until every step is done.',
    sourceStory: 'checklist-guidance.stories.tsx',
    components: ['Checklist'],
    rules: [
      {
        title: 'Steps the person completes',
        body: 'Use Checklist for work the person still has to do, in any order: set up a store, finish a project. Use Timeline for what already happened and Progress for work the system runs.',
      },
      {
        title: 'Let the data decide when it can',
        body: 'Use the default `mode="system"` when the app can verify a step from its own data; the step shows a tick, not a checkbox. Use `mode="manual"` only for steps only the person can confirm.',
      },
      {
        title: 'One action per open step',
        body: 'Give an open step at most one secondary Button or link in ChecklistStepAction. Put longer content, such as commands to run, in ChecklistStepBody. Split a step that needs two actions.',
      },
      {
        title: 'Dismiss only when every step is done',
        body: 'Pass `onDismiss`: its button shows once the last step is done. Remove the Checklist there and remember the choice. Keep a half-done checklist in view.',
      },
    ],
    choices: [
      { choice: 'Checklist', when: 'Steps the person completes, each with its own action.' },
      { choice: 'Timeline', when: 'What already happened to one thing, newest first.' },
      { choice: 'Progress', when: 'One task the system runs.' },
    ],
    related: ['step-indicator', 'timeline', 'collapsible-section'],
  },
  {
    id: 'chip',
    title: 'Chip',
    summary: 'Use Chip for removable members of an editable set or applied filters.',
    sourceStory: 'chip-guidance.stories.tsx',
    components: ['Chip'],
    rules: [
      {
        title: 'Removability is the signal',
        body: 'A Chip represents membership in an editable set. Static labels are Badges, and state words are StatusBadges.',
      },
      {
        title: 'State words are never Chips',
        body: 'Active, Pending, Failed, Cancelled, and similar dictionary states must retain their state-dictionary tone contract.',
      },
      {
        title: 'Name the remove action',
        body: 'Whenever onRemove exists, provide a specific removeLabel for assistive technology.',
      },
      {
        title: 'Disabled means a pending mutation',
        body: 'Disable a Chip while membership removal is in flight, not to represent a deactivated entity.',
      },
    ],
    related: ['badge', 'id-chip', 'status-badge'],
  },
  {
    id: 'choice-card',
    title: 'ChoiceCard',
    summary:
      'Use ChoiceCard when the user picks from a few options that each need a description, a price, an icon or an image to choose between.',
    sourceStory: 'choice-card-guidance.stories.tsx',
    components: ['ChoiceCard', 'ChoiceCardBadge', 'ChoiceCardMedia', 'Checkbox', 'RadioGroup'],
    rules: [
      {
        title: 'The card is the control',
        body: 'A ChoiceCard is a radio (single choice) or a checkbox (`multiple`) itself. Do not build a picker from a clickable Card with onClick, or a div with a role: it misses the arrow keys, Space and the checked state.',
      },
      {
        title: 'Nothing interactive inside',
        body: 'Slots hold text, icons and images. A link or button inside a card is not reachable as its own control. Put an action that belongs to one option next to the group, not in the card.',
      },
      {
        title: 'Current is not selected',
        body: 'Mark the option the customer already has (their current plan) with a ChoiceCardBadge on the title line. The selection is the option they are moving to. Never pre-select the current option to show that it is current.',
      },
      {
        title: 'Name the group and every media tile',
        body: 'Give ChoiceCardGroup an aria-label or aria-labelledby. A media card has no title, so give it an aria-label.',
      },
      {
        title: 'Keep the indicator',
        body: 'The radio dot or check box shows the state in shape, not only in colour. Do not hide it.',
      },
    ],
    replaces: [
      {
        pattern: 'Radio inputs hidden inside bordered boxes that highlight when picked',
        use: ['ChoiceCard'],
      },
    ],
    choices: [
      {
        choice: 'ChoiceCard',
        when: 'Two to about six options that each need more than a label: a plan, a shipping method, an address, an asset.',
      },
      {
        choice: 'RadioGroup',
        when: 'One choice of a few short labels, as one field in a form.',
      },
      {
        choice: 'Select',
        when: 'More than about six options, or little room on the screen.',
      },
      {
        choice: 'Checkbox',
        when: 'Independent on/off settings with short labels.',
      },
      {
        choice: 'A card link',
        when: 'The whole card opens a page. That is navigation, not a choice.',
      },
    ],
    related: ['form', 'badge', 'list-row'],
  },
  {
    id: 'code-block',
    title: 'CodeBlock',
    summary:
      'Present multi-line code for reading, with the switcher reserved for runnable instructions and one annotation intent per block.',
    sourceStory: 'code-block-guidance.stories.tsx',
    components: ['CodeBlock', 'CodeBlockAction', 'InlineCode'],
    rules: [
      {
        title: 'Blocks are for reading, not transport',
        body: 'Use CodeBlock for multi-line code the reader studies or copies whole. Use CopyableText for single values users move elsewhere, and InlineCode for references inside prose.',
      },
      {
        title: 'The switcher is for instructions, not output',
        body: 'Enable packageManagerSwitcher only on shell blocks the reader should run under their own package manager. Terminal output and logs stay plain.',
      },
      {
        title: 'An app that keeps the package manager controls it',
        body: 'When the app stores the package manager itself, for example per project, pass packageManager and onPackageManagerChange. The block then shows that choice and leaves the reader’s default of other blocks alone. Do not add a separate package-manager switch above a single command.',
      },
      {
        title: 'Commands are compact and wrap',
        body: 'Set compact and wrap on a command the reader runs, such as a step of a set-up page. The whole command shows, and Copy returns it on one line. Keep the header for a file or for code the reader studies, and let that code scroll so its lines keep their shape.',
      },
      {
        title: 'App actions live in the actions slot',
        body: 'The DS ships only the copy button. Hang app-specific controls such as an Ask AI button on the actions slot using CodeBlockAction.',
      },
      {
        title: 'A filename names a real file',
        body: 'Set the filename header when the snippet is the contents of a file in the reader’s project. A command to run has no filename.',
      },
      {
        title: 'One notation intent per block',
        body: 'Choose one Shiki notation intent per block: highlight, diff, focus, or word. Stacked intents bury the point of the annotation.',
      },
    ],
    related: ['copyable-text'],
  },
  {
    id: 'collapsible-section',
    title: 'CollapsibleSection',
    summary:
      'Keep one secondary list of rows behind a header that still says how many rows it holds.',
    sourceStory: 'collapsible-section-guidance.stories.tsx',
    components: ['CollapsibleSection', 'Collapsible', 'Accordion'],
    rules: [
      {
        title: 'Collapse what can wait',
        body: 'Use CollapsibleSection for a secondary list on its own card. Rows that are the reason the user came to the page stay open on a plain card.',
      },
      {
        title: 'Do not collapse a single row',
        body: 'A closed section with one row costs a click to save one line. Show the row on a plain card.',
      },
      {
        title: 'Open by default when a row needs the user',
        body: 'Start closed when the rows are routine. When a row has failed or waits on the user, pass `defaultOpen` so the problem is in view.',
      },
      {
        title: 'Tone means action, not volume',
        body: '`tone="warning"` colours the count for rows that wait on the user. `tone="critical"` colours it for rows that have failed. Never use a tone because the count is high.',
      },
      {
        title: 'Name the rows that matter in the detail',
        body: 'When some rows have failed, pass `detail` ("1 failed") with `tone="critical"`. The tone then colours the detail only and the count stays muted: "2 · 1 failed".',
      },
    ],
    replaces: [
      {
        pattern: 'A heading with a chevron button that toggles the content below',
        use: ['CollapsibleSection'],
      },
    ],
    choices: [
      { choice: 'CollapsibleSection', when: 'One secondary list of rows on a card, with a count.' },
      { choice: 'Accordion', when: 'A set of peer panels of prose or form content.' },
      { choice: 'Collapsible', when: 'A bare disclosure that is not a card of rows.' },
    ],
    related: ['list-row'],
  },
  {
    id: 'combobox-free-text',
    title: 'ComboboxFreeText',
    summary: 'Use free-text selection only when a brand-new value is a legitimate domain answer.',
    sourceStory: 'combobox-free-text-guidance.stories.tsx',
    components: ['ComboboxFreeText', 'Combobox', 'Select'],
    rules: [
      {
        title: 'Openness is a domain decision',
        body: 'Use ComboboxFreeText only when typed values outside the suggestion set are valid and should win.',
      },
      {
        title: 'Managed vocabularies stay strict',
        body: 'Use Combobox, Select, or MultiSelect when every valid answer already exists in a managed set.',
      },
      {
        title: 'Pay for openness deliberately',
        body: 'Expect and handle duplicates, spelling variation, normalization, and creation semantics when free text is allowed.',
      },
    ],
    related: ['multi-select'],
  },
  {
    id: 'command',
    title: 'Command',
    summary:
      'Use CommandDialog for the command palette: one search field over a filtered list of pages and actions.',
    sourceStory: 'command-guidance.stories.tsx',
    components: ['Command', 'CommandDialog', 'Kbd'],
    rules: [
      {
        title: 'The palette is a CommandDialog',
        body: 'Open the palette in a CommandDialog from the SearchTrigger in the top bar and from the same keyboard shortcut. Its items are pages to go to and actions to run. Do not build a modal with an input and a list of buttons.',
      },
      {
        title: 'Command filters and moves the focus',
        body: 'CommandInput filters the items, and the arrow keys move between them. Do not write your own filter or key handling.',
      },
      {
        title: 'The dialog returns the focus',
        body: 'Keep CommandDialog mounted and control it with `open`. On close, the focus goes back to the element that had it. Do not save and restore the focus yourself. In the shortcut that opens the palette, check `isPaletteBlocked()` from `lib/shortcut-layers`, and in a page shortcut check `hasPageKeyboard()`.',
      },
      {
        title: 'Show a shortcut with Kbd',
        body: 'Use CommandShortcut for the shortcut of an item, and Kbd for a key anywhere else, such as in a hint or a tooltip. Do not style a `<span>` as a key.',
      },
      {
        title: 'Command is not a form control',
        body: 'To pick a value in a form, use Select, Combobox or MultiSelect. Command is for going somewhere or doing something.',
      },
    ],
    replaces: [
      {
        pattern:
          'A modal with a search input and a list of links or buttons that filters as you type',
        use: ['CommandDialog'],
      },
      { pattern: 'A `<span>` with a border that shows a key such as ⌘K', use: ['Kbd'] },
    ],
    related: ['app-shell', 'combobox-free-text', 'multi-select'],
  },
  {
    id: 'confirm-dialog',
    title: 'ConfirmDialog',
    summary: 'Confirm only consequential actions, and make the consequence and verb explicit.',
    sourceStory: 'confirm-dialog-guidance.stories.tsx',
    components: ['ConfirmDialog', 'AlertDialog'],
    rules: [
      {
        title: 'Confirmation must earn the interruption',
        body: 'Confirm irreversible, bulk, or outward-facing actions. Do not confirm routine reversible changes.',
      },
      {
        title: 'Name the action twice',
        body: 'The title states the consequence and the confirmation button repeats the concrete verb.',
      },
      {
        title: 'Destructive styling follows destructive outcome',
        body: 'A confirmation can be consequential without causing loss. Use destructive only when the action removes or destroys.',
      },
      {
        title: 'Caution for a cost that is not a loss',
        body: 'Use `variant="caution"` for a costly action that destroys nothing, such as "Deploy anyway" after a failed check. Cancel takes the focus and Confirm is an outline button, so the dialog leans toward cancel without a red button.',
      },
      {
        title: 'Keep pending state inside the dialog',
        body: 'Disable repeated submission, preserve context, and close only after the confirmed action succeeds.',
      },
      {
        title: 'Hold confirm until the consequence is known',
        body: 'When the dialog loads what the action affects, set confirmDisabled until it has loaded and give a short confirmDisabledReason. Keep cancel available. Do not rebuild the dialog from AlertDialog atoms to do this.',
      },
    ],
    replaces: [
      {
        pattern: '`window.confirm()`, or a Dialog with its own Cancel and Delete buttons',
        use: ['ConfirmDialog'],
      },
    ],
    choices: [
      {
        choice: 'default',
        when: 'A consequential action the user means to take, such as publishing. Confirm is the filled primary and takes the focus.',
      },
      {
        choice: 'caution',
        when: 'A costly action that is not a loss, such as deploying after a failed check. Cancel takes the focus; Confirm is an outline button.',
      },
      { choice: 'destructive', when: 'A loss. Cancel takes the focus; Confirm is solid red.' },
    ],
    related: ['button'],
  },
  {
    id: 'copyable-text',
    title: 'CopyableText',
    summary: 'Offer copying only for values users genuinely transport elsewhere.',
    sourceStory: 'copyable-text-guidance.stories.tsx',
    components: ['CopyableText', 'CopyButton', 'CopyStateIcon', 'CopyFeedbackProvider'],
    rules: [
      {
        title: 'Copy is a workflow, not decoration',
        body: 'Add copying for URLs, commands, addresses, references, and other values users move into another tool.',
      },
      {
        title: 'Identifiers have a dedicated compact form',
        body: 'Use IdChip for opaque non-secret identifiers and CopyableText when readable content is primary.',
      },
      {
        title: 'Secrets use AnonymizedToken',
        body: 'Do not expose credential-like values through CopyableText.',
      },
      {
        title: 'Truncate without destroying recognition',
        body: 'Choose middle, start, or no truncation according to which portion users recognize while copying the full value.',
      },
      {
        title: 'The parts for a custom trigger',
        body: 'CopyButton is the copy icon button on its own. CopyStateIcon is its icon, for a trigger you build. To show a toast after a copy, mount one CopyFeedbackProvider in a client component and wire the toast there: the design system never toasts.',
      },
    ],
    replaces: [
      {
        pattern: 'A copy icon button that keeps its own "copied" state and timer',
        use: ['CopyableText', 'CopyButton'],
      },
    ],
    related: ['anonymized-token', 'id-chip'],
  },
  {
    id: 'count-badge',
    title: 'CountBadge',
    summary: 'Use CountBadge for a small count on an icon button or inside a button.',
    sourceStory: 'count-badge-guidance.stories.tsx',
    components: ['CountBadge'],
    rules: [
      {
        title: 'A count on a control, not in text',
        body: 'Use CountBadge for unread notifications or alerts on an icon button and for the number of active filters inside a button. A count in running text, a heading or a table cell stays on Badge. Never size, place or colour a Badge or a span by hand for a count.',
      },
      {
        title: 'The badge owns the number',
        body: 'Pass the raw count. CountBadge caps it at max (99+ by default) and renders nothing at 0, so the caller does not branch on zero or cut the number.',
      },
      {
        title: 'Tone from the shared tones',
        body: 'Pass a tone, never a colour class. Unread notifications and active filters are neutral. When the counted items have states, pass the maxTone() result of their tones as it is: warning or critical when the count reports problems. Brand is a rare opt-in under accent rationing, never the routine unread count.',
      },
      {
        title: 'Corner on an icon button, inline in a label',
        body: 'On an icon button use placement="corner" and add relative to the button; a wider count grows away from the icon. Inside a button with words use the inline default, after the label.',
      },
      {
        title: 'The count is part of the name',
        body: 'Pass label with the real count ("120 unread") where nothing beside the number names it; the visible number is then hidden from screen readers. An aria-label on the button replaces its content, so in that case put the count in the aria-label instead. Leave label out where the button text names the count ("Active filters").',
      },
    ],
    choices: [
      {
        choice: 'neutral',
        when: 'A plain count with no urgency: unread notifications, active filters, selected items.',
      },
      {
        choice: 'warning',
        when: 'The count is of items where a person must act or a risk exists.',
      },
      { choice: 'critical', when: 'The count is of failures or blocking problems.' },
      { choice: 'brand', when: 'A rare highlight the product opts into, at most one per view.' },
    ],
    related: ['badge', 'button', 'status-badge'],
  },
  {
    id: 'data-table',
    title: 'DataTable',
    summary:
      'Use the batteries-included collection engine while keeping URL, fetching, and persistence consumer-owned.',
    sourceStory: 'data-table-guidance.stories.tsx',
    components: [
      'DataTable',
      'DataTableRowLink',
      'DataTableColumnHeader',
      'DataTableAddFilter',
      'DataTableAppliedFilters',
      'DataTableSkeletonLine',
      'Table',
    ],
    rules: [
      {
        title: 'Reach for the whole engine',
        body: 'Use DataTable when a collection needs coordinated columns, sorting, filtering, selection, pagination, and list chrome.',
      },
      {
        title: 'Capabilities are opt-in',
        body: 'Enable a capability by supplying its configuration; do not render disabled placeholder controls.',
      },
      {
        title: 'The consumer owns state outside the table',
        body: 'The consumer owns URL state, fetching, authorization, and persistence. DataTable owns one TanStack table instance and UI composition.',
      },
      {
        title: 'Use composition seams before wrappers',
        body: 'Use provided toolbar, row, action, and display seams rather than forking the table or rebuilding its coordinated parts.',
      },
      {
        title: 'A bulk action acts on ids, and rows only display',
        body: 'A selection spans pages and can be restored before its rows load. Act on ctx.selectedRowIds and show ctx.selectedCount as the count in the bar. ctx.selection holds only the rows the table has loaded and can be shorter than the ids. ctx.missingRowIds lists the ids with no row object: an action that needs row data loads them or tells the user, and never runs on fewer rows than the bar says.',
      },
      {
        title: 'Keep the selection across a reload with selectionStorageKey',
        body: "Pass selectionStorageKey (with rowSelection) when a list's selection must survive opening an item and coming back, or a reload. The table restores the stored ids on its first load, stores every change in session storage with the ids of rows on other pages, and switches to the selection stored under a new key. It starts no navigation and no request. Put the list and anything that scopes its rows in the key, such as the route and a channel or project. Without the prop nothing changes.",
      },
      {
        title: 'A row you render yourself takes the ripple',
        body: 'Select all and clear all ripple down the rows. A row returned from renderRow joins in when it merges ctx.ripple: ctx.ripple.className into its className, and ctx.ripple.style spread before its own style (it holds only custom properties, so a drag transform never collides). Set data-state="selected" while the row is selected. A row that ignores ctx.ripple changes at once. Spread ctx.cellProps(columnId) on each cell: it holds the built-in cell\'s classes (the zero-width select cell, the leading cell\'s checkbox gutter), its column indent and its data attributes, so a custom row copies none of them. Spread ctx.selectProps on the row, before its own handlers, so it selects on click while rows are selected, as a built-in row does; a press on a drag handle or a drag never selects.',
      },
      {
        title: 'Shape loading rows like loaded rows',
        body: 'The default loading cell is one text line tall, so one-line columns need nothing. When a cell is taller than one line (a title over a sub-line, an avatar), pass skeletonCells for its column, stacking one DataTableSkeletonLine per text line, so the loading rows keep the loaded row height and the table does not jump.',
      },
      {
        title: 'A row that opens an item opens it from any point',
        body: 'Wrap the item name in DataTableRowLink (pass href, or render a router link). Its link stretches over the row, so the row has one tab stop and one name, and a chevron appears at the row end on hover or keyboard focus. While rows are selected, a click on the row selects it and only the name opens the item: the name shows a small chevron after it on row hover, and turns blue on hover. DataTableRowLink is the one way to mark the cell that opens the item; it does all of this itself. Do not add a chevron after the name, and do not use a row click handler. Buttons, links, inputs, Tooltip triggers, the select checkbox and copy chips stay clickable above it; mark any other control with data-table-row-control. When the row name is a lookup key, see IdChip: the link holds the key as sr-only text beside a row-reveal chip. Such a link has no visible name, so while rows are selected its target is the row-end chevron instead.',
      },
      {
        title: 'Cell text lines up with the header',
        body: 'Badge, StatusBadge, Button and IdChip set --content-inset, the distance from their box to their first letter, and a DataTable cell pulls its first element back by it. Do not add per-column offsets. Mark a leading icon with data-icon="inline-start". Custom styled content sets --content-inset on the element that starts the cell.',
      },
      {
        title: 'Number columns align to the end',
        body: "Set meta: { align: 'end' } (typed as DataTableColumnMeta) on a column of amounts or counts (a total, a quantity) so its digits line up. The header, its sort control and the cells then align to the inline end, which flips in right-to-left. Render the value with Money or tabular-nums. Leave text, status and date columns at the start.",
      },
      {
        title: 'The first column names the row',
        body: 'Start the table with the column that names the row (title, name, key). Put the status column directly after it, as a StatusBadge with appearance="icon". Do not lead with a status, a badge or a count.',
      },
      {
        title: 'No chip or badge in the first or last column',
        body: 'A chip or badge (Badge, StatusBadge chip, Chip) is never in the first or the last column of a table or list: it would sit against the edge of the list. Show the name as plain text first, and the status after it as an icon and a label. This holds for a card or list inside a bordered container too.',
      },
      {
        title: 'Do not use DataTable for static layout',
        body: 'Use Table or DescriptionList when there is no interactive collection behavior to coordinate.',
      },
      {
        title: 'DataTable brings its header and filters',
        body: 'DataTable renders DataTableColumnHeader for sortable columns and DataTableAddFilter and DataTableAppliedFilters for filters. Use these parts on their own only in a table that cannot be a DataTable.',
      },
    ],
    replaces: [
      {
        pattern: 'A table row with a bare "Open" or "View" link in the last column',
        use: ['DataTableRowLink'],
      },
      {
        pattern: 'A `<table>` with hand-written sorting, filters and pagination',
        use: ['DataTable'],
      },
    ],
    related: ['list-header', 'table-pagination'],
  },
  {
    id: 'date-picker',
    title: 'Date picker family',
    summary: 'Choose date inputs by value semantics so timezone conversion is deliberate.',
    sourceStory: 'date-picker-guidance.stories.tsx',
    components: ['DatePicker', 'DateRangePicker', 'DateTimePicker', 'Calendar'],
    rules: [
      {
        title: 'Calendar dates are not instants',
        body: 'Use DatePicker for date-only domain values such as birthdays or reporting dates that should not shift by timezone.',
      },
      {
        title: 'Instants include time and zone semantics',
        body: 'Use DateTimePicker for a precise moment such as a scheduled publication or promotion boundary.',
      },
      {
        title: 'Ranges use one coordinated control',
        body: 'Use DateRangePicker when start and end form one domain value and must be validated together.',
      },
    ],
    related: ['date-time'],
  },
  {
    id: 'date-time',
    title: 'DateTime and RelativeTime',
    summary:
      'Render recency relatively and records absolutely, with formatting owned by FormatProvider.',
    sourceStory: 'date-time-guidance.stories.tsx',
    components: ['DateTime', 'RelativeTime', 'ElapsedTime', 'FormatProvider'],
    rules: [
      {
        title: 'Recency reads relative; records read absolute',
        body: 'Use RelativeTime when the question is freshness. Use DateTime for financial, legal, scheduled, and audit facts.',
      },
      {
        title: 'Never hand-format a date',
        body: 'Use the molecules so the semantic time element, machine-readable value, locale, and timezone remain consistent.',
      },
      {
        title: 'Formatting comes from FormatProvider',
        body: 'Treat locale and timezone as application context. Pass them per call only for a genuine one-off.',
      },
      {
        title: 'Pin locale and timezone under SSR',
        body: "Prevent hydration disagreement for DateTime by making server and client formatting context explicit. RelativeTime and ElapsedTime need no pinning: they depend on the reader's clock, so the server and the first client render show the fallback, and the text follows right after. An app that renders only in the browser shows the text from its first paint.",
      },
      {
        title: 'The other form is a tooltip, not a title',
        body: 'RelativeTime shows the absolute time in a DS Tooltip on hover and always carries it as its accessible description. Pass tooltip={<content />} to show other content, start to show the range and how long it took, and display="duration" for how long a state has lasted ("13 days", with the caller\'s own words around it). Add focusable where keyboard users need the exact time (a time under a StatusBadge label is a tab stop already); never inside a link, a button or other interactive content. Set tooltip={false} inside another tooltip trigger. Never use a native title. Where the exact time is the point, use DateTime.',
      },
    ],
    replaces: [
      {
        pattern: 'A date formatted at the call site, or "3 minutes ago" built by hand',
        use: ['DateTime', 'RelativeTime'],
      },
    ],
    related: ['date-picker', 'money'],
  },
  {
    id: 'description-list',
    title: 'DescriptionList',
    summary: 'Use a description list for labeled facts, not editable values or record collections.',
    sourceStory: 'description-list-guidance.stories.tsx',
    components: ['DescriptionList', 'DescriptionItem', 'DescriptionTerm', 'DescriptionDetail'],
    rules: [
      {
        title: 'Facts, tables, and forms are different shapes',
        body: "Use DescriptionList for one entity's labeled facts, Table for repeated records, and Field-based forms for editable values.",
      },
      {
        title: 'Values may compose display molecules',
        body: 'Use Money, DateTime, StatusBadge, CopyableText, and links inside values instead of reimplementing formatting.',
      },
      {
        title: 'Split long detail surfaces by meaning',
        body: 'Group facts into named sections once one list becomes difficult to scan; do not create arbitrary columns only to reduce height.',
      },
      {
        title: 'Compose items from term and detail',
        body: 'Each fact is a DescriptionItem with a DescriptionTerm and a DescriptionDetail, or a DescriptionListItem with `label` for the short form.',
      },
    ],
    replaces: [
      {
        pattern: 'A two-column grid of label and value `<div>`s on a detail page',
        use: ['DescriptionList'],
      },
    ],
    related: ['form', 'money', 'date-time'],
  },
  {
    id: 'dialog',
    title: 'Dialog and Sheet size',
    summary: 'Size a Dialog or a Sheet by its job with the `size` prop, never with a width class.',
    sourceStory: 'dialog-guidance.stories.tsx',
    components: ['Dialog', 'Sheet', 'Drawer'],
    rules: [
      {
        title: 'The job picks the size',
        body: "Dialogs that do the same job open at the same width. Pick `size` on DialogContent or SheetContent from the job, not from the content's pixel width.",
      },
      {
        title: 'No width classes',
        body: 'Do not set `max-w-[…]`, `min-w-[…]` or `w-[…]` on DialogContent or SheetContent. If no size fits a real job, raise it in the design system.',
      },
      {
        title: 'Small screens are handled',
        body: 'A dialog shrinks to the viewport less 1rem on each side below its breakpoint; `xl` waits for 1024px. A left or right sheet is at most 3/4 of the viewport. Top and bottom sheets ignore `size`.',
      },
      {
        title: 'A bottom sheet on a phone is a Drawer',
        body: 'Use a Drawer for a sheet that slides up from the bottom on a small screen and can be swiped away. On a large screen the same task is a Dialog or a Sheet.',
      },
    ],
    choices: [
      {
        choice: 'Dialog size="default"',
        when: '440px. A confirmation, or a form of a few short fields.',
      },
      {
        choice: 'Dialog size="lg"',
        when: '560px. A form with longer fields, a field group or a short list.',
      },
      {
        choice: 'Dialog size="xl"',
        when: '800px. A wide form, a table, a tree or a grid of choices.',
      },
      {
        choice: 'Dialog size="full"',
        when: 'The viewport less 1rem on each side. A picker or a preview.',
      },
      { choice: 'Sheet size="default"', when: '512px. A short form, a filter or a settings list.' },
      { choice: 'Sheet size="xl"', when: '800px. A table or a wide form beside the page.' },
    ],
    related: ['confirm-dialog', 'form'],
  },
  {
    id: 'dropdown-menu',
    title: 'DropdownMenu',
    summary:
      'Put the actions of a row, a card or a page that do not fit as buttons in one DropdownMenu, opened from a ghost icon button.',
    sourceStory: 'dropdown-menu-guidance.stories.tsx',
    components: ['DropdownMenu', 'ContextMenu', 'Menubar', 'MenubarMenu'],
    rules: [
      {
        title: 'Overflow actions live in one menu',
        body: 'Show the primary action as a Button and put the rest in a DropdownMenu. Its trigger is a ghost `size="icon-sm"` Button with a MoreHorizontal icon and an `aria-label` that names the item, such as "More for Storefront".',
      },
      {
        title: 'A destructive item goes last',
        body: 'Put a destructive item last, after a DropdownMenuSeparator, with `variant="destructive"`. It opens a ConfirmDialog when the result cannot be undone.',
      },
      {
        title: 'A menu runs actions; a select picks a value',
        body: 'A list of options that sets a value in a form is a Select or a Combobox, not a DropdownMenu. A setting that is on or off inside a menu is a DropdownMenuCheckboxItem.',
      },
      {
        title: 'Right-click repeats, it does not replace',
        body: 'A ContextMenu may repeat the actions of the visible menu, but every action must also be reachable without a right click.',
      },
      {
        title: 'A desktop menu bar is a Menubar',
        body: 'Use Menubar with one MenubarMenu per menu only for a desktop-style app menu bar, such as File and Edit in an editor. An admin page does not have one.',
      },
    ],
    replaces: [
      {
        pattern: 'A "…" button that toggles an absolutely positioned `<div>` of buttons',
        use: ['DropdownMenu'],
      },
      {
        pattern: 'A row of icon buttons, one per action, on a table row or a card',
        use: ['DropdownMenu'],
      },
    ],
    related: ['button', 'confirm-dialog', 'list-row'],
  },
  {
    id: 'file-dropzone',
    title: 'FileDropzone',
    summary:
      'Standardize local file selection and validation while leaving transport and persistence app-owned.',
    sourceStory: 'file-dropzone-guidance.stories.tsx',
    components: ['FileDropzone'],
    rules: [
      {
        title: 'The molecule owns local interaction',
        body: 'FileDropzone owns drag-and-drop, file picking, constraints, validation feedback, and removal.',
      },
      {
        title: 'The consumer owns upload lifecycle',
        body: 'Keep authorization, transport, progress, persistence, retry policy, and server errors in the consumer.',
      },
      {
        title: 'State the accepted contract',
        body: 'Make file type, count, and size constraints visible before the user selects a file.',
      },
    ],
    replaces: [
      { pattern: 'A dashed box with a hidden file input and drag handlers', use: ['FileDropzone'] },
    ],
  },
  {
    id: 'form',
    title: 'Form composition',
    summary:
      'Compose accessible fields, validation, grouping, and actions independently of the form-state library.',
    sourceStory: 'form-guidance.stories.tsx',
    components: [
      'Field',
      'FieldSet',
      'FieldReset',
      'FieldError',
      'Input',
      'Textarea',
      'Label',
      'Switch',
      'NativeSelect',
      'Slider',
      'InputOTP',
    ],
    rules: [
      {
        title: 'Every control has one visible label',
        body: 'Compose FieldLabel and the control with a programmatic association. Placeholder text never replaces a label.',
      },
      {
        title: 'Description teaches; error corrects',
        body: 'Use FieldDescription for stable help and FieldError for actionable validation. Do not swap help text for errors in a way that shifts the layout.',
      },
      {
        title: 'Invalid state belongs to field and control',
        body: 'Mark the Field data-invalid. Field then sets aria-invalid on its control and links FieldDescription and FieldError through aria-describedby, so visual and accessible state agree. Do not pass these ids by hand. In composite fields, wrap toolbars and menus in FieldReset. Keep the value and its messages in the Field.',
      },
      {
        title: 'Group by task, not database shape',
        body: "Create short semantic sections, order fields by the user's workflow, and use responsive orientation only when labels remain scannable.",
      },
      {
        title: 'Actions close the form hierarchy',
        body: 'Place one primary submit action last, a neutral cancel beside it, and destructive actions outside the normal save path.',
      },
      {
        title: 'Pending submission preserves context',
        body: 'Disable duplicate submission, communicate progress on the submit action, retain entered values, and surface server errors near the responsible region.',
      },
      {
        title: 'Form state is host-owned',
        body: 'Dashboard extensions use the form APIs exported by @vendure/dashboard. Standalone consumers keep their existing form-state library.',
      },
      {
        title: 'A value the user may not change is read-only, not disabled',
        body: 'Set `readOnly` on an Input or Textarea, also inside an InputGroup, to show a value the user can select and copy but not edit. It takes the read-only fill, a visible step above the field fill, and keeps the cursor and the tab stop. `disabled` is for a control that is unavailable and takes the half-strength fill. Do not draw the read-only look with a muted class.',
      },
      {
        title: 'Pick the control by the value',
        body: 'Text is Input, long text is Textarea. An on/off setting that applies at once is a Switch; a yes/no answer that is saved with the form is a Checkbox. One of a few options is a RadioGroup, one of many is a Select or a Combobox. A number in a range the user drags is a Slider. A one-time code is InputOTP. Do not style a Checkbox as a toggle or build a slider from a range input.',
      },
      {
        title: 'Group, label and select with the field parts',
        body: 'Group related controls in a FieldSet with a FieldLegend. Label a control with FieldLabel inside a Field; Label alone is for a control outside a Field. NativeSelect is for a long or plain list where the browser picker is better, such as a country on a phone; otherwise use Select.',
      },
    ],
    related: ['button', 'confirm-dialog'],
  },
  {
    id: 'hover-card',
    title: 'HoverCard',
    summary:
      'A hover card previews what a link or a name points at. It opens toward the centre of the screen by itself.',
    sourceStory: 'hover-card-guidance.stories.tsx',
    components: ['HoverCard'],
    rules: [
      {
        title: 'Do not set align unless there is a reason',
        body: 'Without an align, HoverCardContent opens toward the centre of the screen: a trigger in the right half lines the card up with its right edge, a trigger in the left half with its left edge. Set align only to pin one edge for a reason of the layout. An explicit align always wins. align="center" brings back the old look, centred on the trigger.',
      },
    ],
    related: ['popover', 'tooltip'],
  },
  {
    id: 'id-chip',
    title: 'IdChip',
    summary:
      'Show compact, copyable, non-secret identifiers only where the exact identity helps the task.',
    sourceStory: 'id-chip-guidance.stories.tsx',
    components: ['IdChip'],
    rules: [
      {
        title: 'Identifiers must earn screen space',
        body: 'Use IdChip on detail, support, and diagnostic surfaces where a user needs the exact identifier.',
      },
      {
        title: 'Dense rows already identify the entity',
        body: 'Do not repeat an opaque ID in every table row unless the identifier is itself a primary lookup key.',
      },
      {
        title: 'Secrets are not IDs',
        body: 'Use AnonymizedToken for secret-like values and CopyableText for readable transported values.',
      },
      {
        title: 'Truncate visually, copy completely',
        body: 'Choose truncation by identifier shape while keeping the full value available to copy. The tooltip of a copyable chip says only Copy, then Copied: the chip shows the start and end, and a click copies all of it. A shortened chip without copy shows the full value in a DS Tooltip, never a native title.',
      },
      {
        title: 'Name what the button copies',
        body: 'Pass a short copyLabel (for example "Copy commit") when several chips share a surface. Leave the value out: the tooltip shows the label alone, and the copy button adds the shown text to its name. Handle a failed copy with onCopyError or a CopyFeedbackProvider. Do not rebuild the chip to change its label.',
      },
      {
        title: 'The whole chip copies',
        body: 'A click anywhere on a copyable chip copies the full value, and the tooltip changes from Copy to Copied. Do not put an IdChip inside a link or a clickable cell that does something else.',
      },
      {
        title: 'A lookup key in a list column reveals on row hover',
        body: 'When a list column holds a lookup key such as a SKU, pass reveal="row": the value reads as plain text until its group/row row is hovered or focused. DataTable and ListRow rows keep a copy chip above their stretched row link, so it copies and does not open the row.',
      },
      {
        title: 'A lookup key that names the row is still a chip',
        body: 'When the lookup key is also the row\'s name (an order code), show it as an IdChip with reveal="row" and keep the DataTableRowLink in the same cell with the key as sr-only text. The row keeps one link named by the key and its end chevron. A click on the chip copies; a click anywhere else on the row opens the item.',
      },
    ],
    replaces: [
      { pattern: 'An ID in a monospace `<span>` with a copy button beside it', use: ['IdChip'] },
    ],
    related: ['anonymized-token', 'copyable-text'],
  },
  {
    id: 'input-group',
    title: 'InputGroup and PasswordInput',
    summary:
      'Put an icon, a unit or a button inside a field with InputGroup. A password field is a PasswordInput.',
    sourceStory: 'input-group-guidance.stories.tsx',
    components: ['InputGroup', 'InputGroupButton', 'PasswordInput'],
    rules: [
      {
        title: 'Add-ons go in InputGroupAddon',
        body: 'Put an icon, a prefix such as "https://", a unit or a button in an InputGroupAddon with `align="inline-start"` or `align="inline-end"`, around an InputGroupInput or an InputGroupTextarea. The group draws one border and one focus ring for all of it. Do not position an icon over an Input with absolute positioning or padding.',
      },
      {
        title: 'A button in a field is an InputGroupButton',
        body: 'A copy, clear or search button inside a field is an InputGroupButton, so it fits the field height and keeps its own focus.',
      },
      {
        title: 'A password field is a PasswordInput',
        body: 'Use PasswordInput for a password. It brings the show/hide toggle with its label and icon. Do not build the eye button yourself.',
      },
      {
        title: 'Still a field',
        body: 'Wrap the group in a Field with a FieldLabel, as for any control. The add-on does not replace the label.',
      },
    ],
    replaces: [
      {
        pattern:
          'An `<Input>` with an icon on top of it through absolute positioning and extra padding',
        use: ['InputGroup'],
      },
      {
        pattern: 'A password input with an eye button that switches the type to "text"',
        use: ['PasswordInput'],
      },
    ],
    related: ['form', 'copyable-text'],
  },
  {
    id: 'issued-secret',
    title: 'IssuedSecret',
    summary:
      'Hand over a secret that was just issued, such as a new API key, as copy-only: never rendered, with a guard before the dialog closes.',
    sourceStory: 'issued-secret-guidance.stories.tsx',
    components: ['IssuedSecret'],
    rules: [
      {
        title: 'Never render the value',
        body: 'The value is never on screen: no text, no blur, no reveal on hover. One button copies it, or one button per format (the plain value, a .env line). The value shows only when the clipboard write fails, in a read-only field for a copy by hand.',
      },
      {
        title: 'Close before a copy warns once',
        body: 'Share one useIssuedSecretGuard between IssuedSecret and IssuedSecretFooter, and pass guard.onOpenChange to the Dialog. Done, the close button, Escape and the backdrop then show a warning before the first copy, and only "Close without copying" closes. It is a destructive-outline button, so the copy button stays the one filled button.',
      },
      {
        title: 'One primary at a time',
        body: 'The first copy button is the primary until the first copy. Then Done takes the primary look. Do not add a second primary to the dialog.',
      },
      {
        title: 'Say where each format goes',
        body: 'Give each format a label that says what it copies and a hint that says where it goes. A hint may show the form with a placeholder, never the secret.',
      },
      {
        title: 'Stored secrets are SecretValue',
        body: 'A secret the user can load again later, such as an environment variable value, is a SecretValue. IssuedSecret is only for a value the system shows once.',
      },
    ],
    related: ['secret-value', 'anonymized-token', 'confirm-dialog'],
  },
  {
    id: 'layout',
    title: 'Layout primitives',
    summary:
      'Use Stack, Inline, Grid, Spacer, Inset, Text and Surface between and around components, each with a fixed set of values.',
    sourceStory: 'layout-guidance.stories.tsx',
    components: ['Stack', 'Inline', 'Grid', 'Spacer', 'Inset', 'Text', 'Surface'],
    replaces: [
      {
        pattern: 'A div that only sets a flex column and a gap between components',
        use: ['Stack'],
      },
      { pattern: 'A div that only sets a flex row and a gap between components', use: ['Inline'] },
      { pattern: 'A grid with its own breakpoints for equal columns', use: ['Grid'] },
      { pattern: 'An empty `flex-1` div, or `ml-auto` on the last item', use: ['Spacer'] },
      { pattern: 'A div that only adds padding', use: ['Inset'] },
      { pattern: 'A heading or paragraph with hand-picked type classes', use: ['Text'] },
      { pattern: 'A rounded div with a surface background for plain content', use: ['Surface'] },
    ],
    rules: [
      {
        title: 'Around components, not inside them',
        body: 'The primitives set the space between existing components. A component with its own parts keeps its layout: form fields go in Field and FieldGroup, card content in the Card parts, a page title and its actions in PageHeader, dialog actions in DialogFooter.',
      },
      {
        title: 'One scale, named steps',
        body: 'The steps are none, tight (4px), control (8px), item (12px), field (16px), group (24px) and section (32px). They set the gap of Stack, Inline and Grid and the padding of Inset. Stack, Grid and Inset start at field, Inline at control. No primitive takes a className or a style.',
      },
      {
        title: 'Rows and columns',
        body: 'Stack is a column that stretches its children, Inline is a row that centers them. Only Inline takes `wrap`. Spacer takes the free space of a row or a column; the gap stays on both sides of it.',
      },
      {
        title: 'Grid follows its own width',
        body: 'Grid takes 2, 3 or 4 `columns`. A column is 16rem or more, so a narrow Grid shows fewer columns and ends at one, also in a wide window. Do not add breakpoints.',
      },
      {
        title: 'Text: element and role are two choices',
        body: 'Text needs `as` for the HTML element, so set the heading level by the page outline, and takes `variant` heading, body or caption for the look. `subdued` marks secondary information. A page title is a PageHeaderTitle and a panel title is a CardTitle.',
      },
      {
        title: 'Surface is a background, not a panel',
        body: 'Surface takes `level` inset, surface or raised, and `bordered`. It has no padding: put an Inset inside. Content with a title, actions or rows is a Card.',
      },
    ],
    choices: [
      { choice: 'Stack', when: 'The components sit under each other.' },
      { choice: 'Inline', when: 'The components sit side by side.' },
      { choice: 'Grid', when: 'Peers sit in equal columns.' },
      { choice: 'Spacer', when: 'What follows belongs at the end of the row.' },
      { choice: 'Inset', when: 'Content needs padding on all sides.' },
      { choice: 'Text', when: 'A heading, a paragraph or a note that no component owns.' },
      { choice: 'Surface', when: 'Content needs a background level and no component fits.' },
    ],
  },
  {
    id: 'list-header',
    title: 'ListHeader',
    summary: 'Use list-page chrome without duplicating PageHeader or the DataTable engine.',
    sourceStory: 'list-header-guidance.stories.tsx',
    components: ['ListHeader', 'ListHeaderChips'],
    rules: [
      {
        title: 'PageHeader still owns the page title',
        body: 'Place PageHeader first. ListHeader owns collection controls and applied filters, not the page heading hierarchy.',
      },
      {
        title: 'Use it outside DataTable',
        body: 'Reach for ListHeader when composing a collection view manually. DataTable already assembles its own coordinated list chrome.',
      },
      {
        title: 'Controls and applied filters have separate zones',
        body: 'Keep search, filter, sort, and view controls together; render the Chip row only when filters are active.',
      },
    ],
    related: ['data-table', 'page-header', 'table-pagination'],
  },
  {
    id: 'list-row',
    title: 'ListRow',
    summary:
      'Render a short list of entities where each row opens one detail page from any point of the row.',
    sourceStory: 'list-row-guidance.stories.tsx',
    components: [
      'ListRow',
      'ListRowLink',
      'ListRowChevron',
      'ListRowActions',
      'ListRowMeta',
      'ListRowSwap',
      'ListRowTrailing',
      'ListRowGroupHeading',
      'Item',
    ],
    rules: [
      {
        title: 'Rows to open, columns to compare',
        body: 'Use ListRow for a short list the user scans and opens one row of. Use DataTable when the user sorts, filters, pages, selects in bulk, or compares values across rows.',
      },
      {
        title: 'One link per row, over the whole row',
        body: 'Put exactly one ListRowLink in a row. It stretches over the row, so the row has one tab stop and one name. Never make one cell the only link.',
      },
      {
        title: 'A row without a page gets no link',
        body: 'When the row opens nothing, use ListRowTitle and leave out ListRowChevron. No hover fill, no pointer.',
      },
      {
        title: 'The link holds the title only',
        body: 'The link text is the accessible name of the row. Put who, how many, and how long in ListRowMeta, and state in a StatusBadge in ListRowTrailing.',
      },
      {
        title: 'Controls stay above the link',
        body: 'Buttons, menus, links, Tooltip triggers, IdChip, and CopyableText inside the row keep their own click. Another element that must stay hoverable takes `data-list-row-control`.',
      },
      {
        title: 'Hidden actions are never the only way',
        body: 'ListRowActions appears on hover or focus. Every action in it is also available on the detail page.',
      },
      {
        title: "One action takes the last value's place",
        body: 'When a row has one action and ends with a value (a size, a count), put both in a ListRowSwap: the value holds the row end at rest, and the action fades in its place on hover, on focus and on touch screens. Use ListRowActions for a menu or more than one action. Name the action after its row (`Restore to today, 01:00`).',
      },
      {
        title: 'Group rows under a heading, not in a wrapper',
        body: 'To group rows by day or kind, put a ListRowGroupHeading before each group, as a sibling of the rows. It takes the rule above, and the first row under it drops its own. Do not wrap a group in its own element: the heading then loses its rule.',
      },
      {
        title: 'Only rows added later animate',
        body: 'Set enter="new" on a row the user just created, and enter={{ stagger: n }} (n = 0, 1, 2…) on rows that a "Show older" action adds. Rows of the first render take no enter, so the list does not animate on page load.',
      },
      {
        title: 'Item is not a list row',
        body: 'Item is a plain layout block of media, text and actions. A row in a list the user scans, especially one that opens a page, is a ListRow with a ListRowLink. Do not build list rows from Item.',
      },
    ],
    replaces: [
      {
        pattern: 'A list row with a bare "Open" link, or a chevron that is the only link',
        use: ['ListRowLink', 'ListRowChevron'],
      },
      { pattern: 'A flex row of `<div>`s with a title, meta text and actions', use: ['ListRow'] },
    ],
    related: ['collapsible-section', 'data-table', 'id-chip', 'status-badge'],
  },
  {
    id: 'money',
    title: 'Money',
    summary: 'Render minor-unit amounts with explicit currency and shared locale context.',
    sourceStory: 'money-guidance.stories.tsx',
    components: ['Money'],
    rules: [
      {
        title: 'Amounts enter as minor units',
        body: "Pass the integer amount using the currency's minor units. Do not divide ad hoc at the call site.",
      },
      {
        title: 'Currency is domain data',
        body: 'Take currency from the record or channel context, never from the browser locale.',
      },
      {
        title: 'Locale comes from FormatProvider',
        body: 'Use shared formatting context and override it only for a real one-off.',
      },
      {
        title: 'Tables align amounts for comparison',
        body: 'Right-align monetary columns, use tabular numbers, and render negatives and zero consistently.',
      },
    ],
    replaces: [
      { pattern: 'An amount formatted with `toFixed` and a currency symbol', use: ['Money'] },
    ],
    related: ['date-time'],
  },
  {
    id: 'multi-select',
    title: 'MultiSelect',
    summary:
      'Pick several values from a managed set in one searchable field: the picks are chips on one line, and the rest go behind a "+N" chip.',
    sourceStory: 'multi-select-guidance.stories.tsx',
    components: ['MultiSelect'],
    rules: [
      {
        title: 'Use MultiSelect for several values from a managed set',
        body: 'Use MultiSelect when several values may be picked from a set that already exists, such as facet values, channels or roles. It is searchable, so it also fits long sets.',
      },
      {
        title: 'Small visible sets may use checkboxes',
        body: 'Prefer a checkbox group when the option set is short and seeing every choice improves the task.',
      },
      {
        title: 'Search large sets on the server',
        body: 'Pass `onSearchChange` and give the results as `items`, with `isLoading` while they load. Pass the items of saved values as `selectedItems`, so their chips have labels before any search.',
      },
      {
        title: 'Group the options of a mixed set',
        body: 'When the values come from several sets, such as the facets of facet values, pass `itemToGroup`. The list shows each group under its name, and the "+N" tooltip names a hidden value as "group · label".',
      },
      {
        title: 'Do not rebuild the field from Combobox parts',
        body: 'MultiSelect keeps the field one line and 34px high, keeps the list open and in place while the user picks, and handles Enter, Backspace and Escape. Compose ComboboxChips yourself only when the values are free text.',
      },
    ],
    replaces: [
      {
        pattern: 'A Combobox with chips that wrap onto new lines as values are picked',
        use: ['MultiSelect'],
      },
      {
        pattern: 'A select trigger that lists the picked labels joined with commas',
        use: ['MultiSelect'],
      },
    ],
    related: ['combobox-free-text'],
  },
  {
    id: 'page-header',
    title: 'PageHeader',
    summary: 'State what the view is and place its action hierarchy in one predictable header.',
    sourceStory: 'page-header-guidance.stories.tsx',
    components: [
      'PageHeader',
      'PageHeaderActions',
      'PageHeaderBack',
      'PageHeaderBackRow',
      'PageHeaderFacts',
      'PageHeaderFact',
    ],
    rules: [
      {
        title: 'The title says what this is',
        body: 'Use an entity name or concise page noun, not an instruction or sentence.',
      },
      {
        title: 'At most one primary action',
        body: 'Place one filled Button in the actions slot; step supporting actions down or move them into overflow.',
      },
      {
        title: 'Title-adjacent content describes identity or state',
        body: 'Badges and StatusBadges may sit beside the title. Controls and routine actions do not.',
      },
      {
        title: 'Keep the hierarchy stable on small screens',
        body: 'Allow actions to wrap or collapse without moving the page identity below transient controls.',
      },
      {
        title: 'Back link and facts are header parts',
        body: 'The link up to the parent page is a PageHeaderBack in a PageHeaderBackRow above the title. Short facts about the subject, such as the status, the region or the created date, go in PageHeaderFacts with one PageHeaderFact each. Do not add a breadcrumb line or a row of badges by hand.',
      },
    ],
    replaces: [{ pattern: 'An `<h1>` with a flex row of buttons beside it', use: ['PageHeader'] }],
    related: ['button', 'list-header', 'status-badge'],
  },
  {
    id: 'popover',
    title: 'Popover',
    summary:
      'A popover holds content the user reads or edits next to its trigger. It opens toward the centre of the screen by itself.',
    sourceStory: 'popover-guidance.stories.tsx',
    components: ['Popover'],
    rules: [
      {
        title: 'Do not set align unless there is a reason',
        body: 'Without an align, PopoverContent opens toward the centre of the screen: a trigger in the right half lines the popover up with its right edge, a trigger in the left half with its left edge. Set align only to pin one edge for a reason of the layout, such as a popover that must line up with a field. An explicit align always wins. align="center" brings back the old look, centred on the trigger.',
      },
    ],
    related: ['tooltip'],
  },
  {
    id: 'progress',
    title: 'Progress',
    summary:
      'Show task completion or usage against a limit, toned only when the level has a consequence.',
    sourceStory: 'progress-guidance.stories.tsx',
    components: ['Progress', 'ProgressValue'],
    rules: [
      {
        title: 'Tone follows consequence, not fill level alone',
        body: 'A usage meter turns `warning` near a limit the user must act on and `critical` at or over it. A task progress bar stays `default`.',
      },
      {
        title: 'Tone never carries the value alone',
        body: 'Pair a toned bar with ProgressValue or text that states the amount and the limit.',
      },
      {
        title: 'One bar per measure',
        body: 'Use Progress with a value for a meter. Do not draw segmented or hand-colored meters.',
      },
      {
        title: 'Indeterminate when the length is unknown',
        body: 'Pass `value={null}` when the work has no measurable progress, such as a build. Do not invent a percentage or loop a fake value.',
      },
      {
        title: 'One bar per step of a pipeline',
        body: 'A done step is `success` at 100, a failed step `critical` at 100, the running step `progress` with `value={null}`, and a step that has not started `default` at 0. A step that stopped and needs nothing from the user is `neutral` at 100.',
      },
    ],
    choices: [
      { choice: 'default', when: 'Task progress, or a meter with no limit the user must act on.' },
      { choice: 'progress', when: 'The running step of a pipeline. It fills in the info colour.' },
      {
        choice: 'info',
        when: 'A level worth noting that is neither good nor bad. Running work is `progress`.',
      },
      {
        choice: 'success',
        when: 'A meter whose filled level is the healthy outcome, or a done step.',
      },
      { choice: 'warning', when: 'Near a limit the user must act on.' },
      { choice: 'critical', when: 'At or over the limit, or a failed step.' },
      {
        choice: 'neutral',
        when: 'A step that stopped and needs nothing from the user, such as a cancelled one.',
      },
    ],
    related: ['status-badge', 'stat-card'],
  },
  {
    id: 'secret-value',
    title: 'SecretValue',
    summary:
      'Show a secret that the server returns only on request as a fixed mask, loaded and revealed by a click.',
    sourceStory: 'secret-value-guidance.stories.tsx',
    components: ['SecretValue'],
    rules: [
      {
        title: 'Loaded on request, not on the client',
        body: 'Use SecretValue when the server returns the value only on request, such as an environment variable value. When the full value is already on the client, use AnonymizedToken.',
      },
      {
        title: 'Reveal is a click, never hover',
        body: 'Each load is a server read that may be audited. Load and reveal only on a click of the reveal button, never on hover or focus.',
      },
      {
        title: 'The consumer owns the fetch',
        body: 'Pass loadValue. SecretValue owns the hidden, loading, revealed and error states. Do not fetch every secret up front to fill a value.',
      },
      {
        title: 'A secret shown once is IssuedSecret',
        body: 'A secret that was just issued and cannot be loaded again, such as a new API key, is copy-only: use IssuedSecret.',
      },
      {
        title: 'Hide clears the value',
        body: 'Hiding drops the loaded value from state. Copy while hidden loads the value and copies it without revealing it.',
      },
      {
        title: 'The value never goes in a title or label',
        body: 'The value is visible text only after a deliberate reveal. Never put it in a title, an accessible label or a tooltip. A cut value stays reachable by scrolling and by Copy.',
      },
      {
        title: 'A shown value moves nothing',
        body: 'A shown value is one line. When it is longer than its place, the chip lies over the next cells of its table row, up to the first cell with a control, and its end fades. A value still too long scrolls sideways in the chip. Keep the row actions in their own cell.',
      },
    ],
    replaces: [
      {
        pattern: 'A masked value with an eye button that fetches and shows the secret',
        use: ['SecretValue'],
      },
    ],
    related: ['anonymized-token', 'copyable-text', 'issued-secret'],
  },
  {
    id: 'sidebar',
    title: 'Sidebar',
    summary:
      "For the current page, exactly one icon in the sidebar takes the active colour: the current item's own icon, or its group's icon.",
    sourceStory: 'sidebar-guidance.stories.tsx',
    components: [
      'Sidebar',
      'Avatar',
      'SidebarProvider',
      'SidebarMenu',
      'SidebarMenuButton',
      'SidebarMenuSub',
      'SidebarMenuSubButton',
      'SidebarLevels',
      'SidebarLevel',
      'SidebarLevelBack',
      'SidebarIdentityButton',
      'SidebarIdentityText',
      'SidebarTrigger',
      'SidebarInput',
      'SidebarMenuAction',
      'SidebarMenuBadge',
      'SidebarGroupAction',
    ],
    rules: [
      {
        title: 'One icon shows the current page',
        body: "If the current item has its own icon, only that icon takes the active colour and its group's icon stays neutral. If the current item has no icon, its group's icon takes it. In the icon rail the nested items are hidden, so the group's icon takes it.",
      },
      {
        title: 'Set hasActiveChild on every group that holds the current page',
        body: "Pass `hasActiveChild` to SidebarMenuButton whenever one of the group's items is the current page, with or without an icon on that item. Do not work out whether the item has an icon: SidebarMenuSubButton and SidebarMenuButton pick the one icon together. Set `active` on the nested SidebarMenuSubButton as well.",
      },
      {
        title: 'A closed group still lights its icon',
        body: 'Keep `hasActiveChild` on a group whose nested items are not mounted: its icon is then the one that takes the active colour.',
      },
      {
        title: 'The group gets no fill and no bar',
        body: '`hasActiveChild` changes the icon only. Use `active` for an item that is itself the current page; it also gets the sliding pill (or the fill and the bar in a SidebarMenu with `slidingIndicator={false}`). Never set both on one button.',
      },
      {
        title: 'An area with its own navigation is a second level',
        body: "Use SidebarLevels with one SidebarLevel per level, and start the second level with SidebarLevelBack (a chevron and the area's name). Set `level` from the route. Do not nest the area's pages as a sub-list, and do not add a second sidebar.",
      },
      {
        title: 'The account or user switch is a SidebarIdentityButton',
        body: 'Render SidebarIdentityButton as the trigger of its menu, with an Avatar and a SidebarIdentityText (a title over an optional caption) as children. It brings the chevron, the open fill and the icon rail: the text and the chevron fade, the avatar stays. Do not hide the text with useSidebar().state, and do not build the row from SidebarMenuButton by hand.',
      },
      {
        title: 'An account is square, a person is round',
        body: 'Pass `shape="square"` to the Avatar of an account, an organisation or a channel. Keep the default round Avatar for a person. Do not set a radius on Avatar, AvatarImage or AvatarFallback.',
      },
      {
        title: 'One provider for the sidebar state',
        body: 'Wrap the sidebar and the page in one SidebarProvider. It owns the open and collapsed state and the keyboard shortcut. Do not keep that state in the app.',
      },
    ],
  },
  {
    id: 'sidebar-menu-flyout',
    title: 'SidebarMenuFlyout',
    summary:
      "In the collapsed icon rail, a group's items open in a SidebarMenuFlyout beside its icon.",
    sourceStory: 'sidebar-menu-flyout-guidance.stories.tsx',
    components: ['SidebarMenuFlyout'],
    rules: [
      {
        title: 'Use it for a group in the icon rail',
        body: 'When the sidebar collapses to icons, the items of a group are hidden. Render the group as a SidebarMenuFlyout: SidebarMenuFlyoutTrigger with the group icon and its name, and SidebarMenuFlyoutContent with `label` set to the group name and one SidebarMenuFlyoutItem per page. Hover or focus opens it.',
      },
      {
        title: 'The title row is the label',
        body: "The flyout's title row lines up with the icon, so the title reads as the icon's label. Do not add a Tooltip to the same icon.",
      },
      {
        title: 'Mark the current page',
        body: 'Pass `hasActiveChild` to the trigger when one of its items is the current page, and `active` to that SidebarMenuFlyoutItem, as in the expanded sidebar.',
      },
      {
        title: 'Not for a single page',
        body: 'A group with no items, or an item that is itself a page, stays a SidebarMenuButton. Its name shows in a Tooltip in the rail.',
      },
    ],
    replaces: [
      {
        pattern: 'A Popover or HoverCard opened from a rail icon with a list of links',
        use: ['SidebarMenuFlyout'],
      },
    ],
    related: ['sidebar', 'app-shell'],
  },
  {
    id: 'stat-card',
    title: 'StatCard',
    summary: 'Reserve cards for a small set of page-framing KPIs with explicit comparison context.',
    sourceStory: 'stat-card-guidance.stories.tsx',
    components: ['StatCard'],
    rules: [
      {
        title: 'A number must frame the page',
        body: 'Use StatCard for a few KPIs that orient the entire view. Use inline text for local facts and a chart for shape over time.',
      },
      {
        title: 'Every delta names its comparison',
        body: 'State the window or baseline; an isolated percentage is not meaningful.',
      },
      {
        title: 'Tone follows consequence, not arrow direction',
        body: 'An increase can be harmful and a decrease can be healthy. Map the domain meaning before choosing tone.',
      },
      {
        title: 'Avoid walls of cards',
        body: 'Once every fact becomes a StatCard, the hierarchy disappears. Keep the set deliberately small.',
      },
    ],
    related: ['money'],
  },
  {
    id: 'state-views',
    title: 'LoadingState, EmptyState, and ErrorState',
    summary:
      'Render waiting, successful emptiness, and failure as distinct states with the right recovery.',
    sourceStory: 'state-views-guidance.stories.tsx',
    components: [
      'LoadingState',
      'EmptyState',
      'ErrorState',
      'Empty',
      'Skeleton',
      'SkeletonCard',
      'SkeletonFact',
      'SkeletonField',
      'SkeletonLine',
      'SkeletonListRow',
      'SkeletonPageHeader',
      'Spinner',
      'RefreshIcon',
    ],
    rules: [
      {
        title: 'Ask waiting, empty, or failed in that order',
        body: 'Loading means the answer is in flight, Empty means the request succeeded with nothing, and Error means the system failed.',
      },
      {
        title: 'Empty states teach the first action',
        body: 'Explain what belongs in the region and offer the one concrete action that creates the first item.',
      },
      {
        title: 'Filtered empty recovers the query',
        body: 'When data exists but filters hide it, offer clear filters or a broader search rather than a create action.',
      },
      {
        title: 'Tables own their perimeter',
        body: 'When EmptyState or ErrorState replaces a table body, it renders flush within the table container: neither draws a box by default. Do not add an inset dashed outline; pass bordered only for a drop zone.',
      },
      {
        title: 'Compact with an icon inside a card',
        body: 'Inside a card, a secondary panel or a side column, use size="sm" with the icon prop: a faint 28px icon, then the title. Use the full size with an illustration only for a whole page or a whole list, such as a table body. Compact keeps a title, a description and at most one action, and sits flush.',
      },
      {
        title: 'Errors own the failure',
        body: 'Use ErrorState, take responsibility in the copy, and offer retry only when retry can help.',
      },
      {
        title: 'One illustration, once per region',
        body: 'Use a scenario-matched illustration for a whole empty or error region, never inside populated rows or repeated cards.',
      },
      {
        title: 'Skeleton for known shape; spinner for compact unknown shape',
        body: 'Default to skeletons for tables and detail panes. Use a spinner for compact regions where skeleton rows would misrepresent the result.',
      },
      {
        title: 'A page loads into a skeleton in its own shape',
        body: 'Pass skeleton parts as LoadingState children, laid out like the loaded page: SkeletonPageHeader for a PageHeader, SkeletonCard for a Card, SkeletonListRow for a ListRow, SkeletonField for a Field with an input, SkeletonFact for a DescriptionList item, and SkeletonLine for any other line of text (size it with the text utility of the text it stands in for). Each part is as tall as its real component, so content fills in place. Use one LoadingState per region that loads together: it is the one live region, and the parts stay silent. A DataTable draws its own loading rows. Do not fall back to the bare rows bars where the shape is known.',
      },
      {
        title: 'Nothing shows for a fast load',
        body: 'LoadingState stays transparent for its first 150ms (delay), while holding its space, so a fast load never flashes a placeholder. Keep the default. Pass delay={0} only when something else already delays the loading view.',
      },
      {
        title: 'A spinner is for a control, not a region',
        body: 'Use Spinner inside a Button or next to a field that is working. A region or page that is loading uses LoadingState or the skeleton parts that match its layout. Never render "Loading…" text alone.',
      },
      {
        title: 'A refresh control turns its own icon',
        body: 'Give a refresh button or menu item RefreshIcon, set spinning while the reload runs, and put aria-busy on the control. The icon keeps its shape, size and place, and finishes its turn when the reload ends. Never swap the icon for a Spinner, or add animate-spin to an icon. A control that does other work, such as saving, uses Spinner.',
      },
    ],
    replaces: [
      {
        pattern: 'A centred "No items yet" paragraph, or "Loading…" text',
        use: ['EmptyState', 'LoadingState'],
      },
      { pattern: 'A red paragraph with the error message and a retry link', use: ['ErrorState'] },
    ],
    related: ['button'],
  },
  {
    id: 'status-badge',
    title: 'StatusBadge and state dictionary',
    summary: 'Map domain states to the six shared tones by consequence for the viewer.',
    sourceStory: 'status-badge-guidance.stories.tsx',
    components: ['StatusBadge', 'LiveIndicator'],
    rules: [
      {
        title: 'Tone follows consequence, not the verb',
        body: 'The same state word can map differently across domains. Build domain-specific state dictionaries rather than a global string map.',
      },
      {
        title: 'Critical means intervene',
        body: 'Reserve critical for failed, blocked, invalid, or service-affecting conditions. User-cancelled terminal states are neutral.',
      },
      {
        title: 'Pending splits by who acts next',
        body: "Waiting that the system or another person resolves is progress, blue with no icon: commonStates.pending sets icon to false. Pending that waits for the viewer's own action is warning, declared by that domain.",
      },
      {
        title: 'Positive terminal or healthy operating is success',
        body: 'Use success for completed, approved, enabled, healthy, and operating states rather than brand or neutral.',
      },
      {
        title: 'Unknown wire values fall back safely',
        body: 'Use the state dictionary helpers so unknown values remain neutral and warn in development instead of receiving invented color. An unknown state shows its name in sentence case words ("ValidatingCustomer" reads "Validating customer"), never the code word.',
      },
      {
        title: 'Pick the appearance by the room it has',
        body: 'Use the default chip for a status that stands alone (size="lg" beside a page title). Inside a tinted or accent surface, use appearance="bare": the icon and tinted label without the box, never a chip inside a coloured card. A count beside a title, such as "2 warnings" in a card header, also uses appearance="bare" (size="lg" beside a text-sm title): it is as high as the title text. A status that every row of a table or list shows uses appearance="icon": the tone icon and a neutral label. Never plain coloured text (appearance="text") in a column. Use dot for a group of chips that is not a column, and icon={false} only for an inline chip whose label already names the tone. Use appearance="dot" only where no word fits, and still pass the label: it stays as screen-reader text.',
      },
      {
        title: 'Status comes after the name, never at an edge',
        body: 'In a table or list the name comes first and the status directly after it. A StatusBadge chip is never in the first or the last column: it would sit against the edge of the list.',
      },
      {
        title: 'A status column is an icon and a label, with the icon in its tone colour',
        body: 'Do: when every row of a table shows a status, use appearance="icon" on every row: the tone icon with no box, then the label in neutral text. The icon keeps its tone colour for every state, green for success included; only the label is neutral. Example: a deployments table shows Ready with a green icon, Failed with a red icon, Building with a blue spinner. An orders list shows one line per order with no time under it: a blue icon for an order to fulfil (Payment settled), a grey truck for Shipped, a green check for Delivered, a grey slash for Cancelled and a red icon for a declined payment. Labels are words ("Payment settled"), not code words. Give each group of states its own icon shape, so the column reads without colour. Don\'t: plain coloured text (appearance="text") in a column, a grey icon for a finished success, a coloured label, or a chip in every row.',
      },
      {
        title: 'A spinner means work that runs right now',
        body: 'Use the progress tone, and its spinner, only for work that runs right now and ends in seconds or minutes: a build, a deploy, a running job. A state that lasts hours or days, such as an order that is Shipped, gets a still icon (icon={<TruckIcon />}) and a neutral tone. Pending, waiting on the system or another person, is the progress tone with no icon (icon={false}): blue, and nothing spins.',
      },
      {
        title: 'A live dot means a state that stays on',
        body: 'Use LiveIndicator, a tone dot with a soft pulsing ring, for a state that stays on rather than ends: a live log stream, a service that runs right now. Keep the progress spinner for work that ends. Pass pulse={false} where a spinner or progress sweep on the same page already moves for the same state. Give the dot a visible label or a label prop, or leave both out when the text beside it says the same.',
      },
      {
        title: 'A chip marks only the exception',
        body: 'Do: a chip or badge signals importance, so use its colour sparingly: put a chip only on the exception that needs attention, and show nothing for the normal state, when the normal state is far more common. Example: a products list shows no mark on an enabled product and a "Disabled" chip on a disabled one. Don\'t: a chip on every row, or a chip for the normal state. A table where every row has a status uses the icon and label instead.',
      },
      {
        title: 'The second line holds one time',
        body: 'Pass detail for a second line under the label, with the one time that matters for the state: an ElapsedTime that counts up for a state that is happening ("1m 15s") or waiting ("Waiting 9m 07s"), a RelativeTime for when it finished ("2 minutes ago", "yesterday"), and how long a state that continues has lasted ("for 13 days"). Write each time once, with no Tooltip around it: <ElapsedTime since={startedAt} tooltip /> for a count, <RelativeTime value={finishedAt} start={startedAt} /> for a finished state (its tooltip shows the range and the duration), and your own word "for" before <RelativeTime value={since} display="duration" /> for a state that continues. Under the label each time is a tab stop and its tooltip opens beside the status block, so the label stays readable and the table needs no Duration or Created column.',
      },
      {
        title: 'The chip brings its own icon',
        body: 'Each tone shows its own icon, and progress spins. Pending is progress with icon={false}: blue, no icon, no spinner. Never put an icon in children: pass a more exact shape as icon={<Icon />}.',
      },
      {
        title: 'Quiet normal, loud abnormal in a list column',
        body: 'When most rows of a list column share one normal state (Enabled, Public), pass reveal="row" for that state only: its badge shows while its group/row row is hovered or focused, and the other states always show. The consumer decides which state is normal.',
      },
      {
        title: 'A state explains itself in a tooltip',
        body: 'To say why a state is what it is (which service is degraded, since when), render the StatusBadge as the TooltipTrigger: <TooltipTrigger render={<StatusBadge …/>} />. The badge then becomes a tab stop with the focus ring, and a chip takes the hover fill. Do not wrap it in a Button. A lone dot never opens a tooltip.',
      },
    ],
    replaces: [
      {
        pattern: 'A coloured pill with the status colour picked at the call site',
        use: ['StatusBadge'],
      },
    ],
    choices: [
      { choice: 'neutral', when: 'Inert, or terminal without failure.' },
      { choice: 'info', when: 'A noteworthy fact with no positive or negative valence.' },
      { choice: 'success', when: 'Positive terminal, healthy, enabled, or operating.' },
      { choice: 'warning', when: 'Human action is needed or risk is present.' },
      { choice: 'critical', when: 'Failed, blocked, invalid, or service-affecting.' },
      {
        choice: 'progress',
        when: 'The system is working (spinner), or waiting on the system or another person (pending: no icon).',
      },
    ],
    related: ['badge', 'chip'],
  },
  {
    id: 'table-pagination',
    title: 'TablePagination',
    summary:
      'Use the standalone collection footer only when DataTable is not coordinating pagination.',
    sourceStory: 'table-pagination-guidance.stories.tsx',
    components: ['TablePagination', 'Pagination', 'PaginationLink'],
    rules: [
      {
        title: 'DataTable already owns its footer',
        body: 'Use TablePagination when composing a collection manually; do not add a second pagination system around DataTable.',
      },
      {
        title: 'Capabilities appear only when wired',
        body: 'Hide page-size and navigation controls when the consumer has not provided the state and handlers that make them work.',
      },
      {
        title: 'URL-owned pagination uses links',
        body: 'Use anchor navigation when pages have meaningful URLs and should support browser affordances; use buttons for local state.',
      },
      {
        title: 'Pagination is for page links',
        body: 'Use TablePagination for a table or a list. Use Pagination with PaginationLink only when each page is its own URL, such as pages of public search results.',
      },
    ],
    related: ['data-table', 'list-header'],
  },
  {
    id: 'tabs',
    title: 'Tabs and TabsNav',
    summary:
      'Switch views of one subject with Tabs. Switch between routes of one area with TabsNav.',
    sourceStory: 'tabs-guidance.stories.tsx',
    components: ['Tabs', 'TabsNav', 'TabsLink'],
    rules: [
      {
        title: 'Panels or routes',
        body: 'Use Tabs with TabsList, TabsTrigger and TabsContent when the panels belong to one page and the URL does not change. Use TabsNav with one TabsLink per route when each tab is its own page: it is a `<nav>` of links with `aria-current="page"`, not a tablist.',
      },
      {
        title: 'The page sections use the line look',
        body: 'Section tabs under a PageHeader use `variant="line"` on TabsList; TabsNav has that look already. The boxed default is for a small switch inside a card.',
      },
      {
        title: 'The router owns the active link',
        body: 'Pass `render` with your router link to TabsLink. A router link that sets `aria-current` on the active route needs no `active`; otherwise set `active` yourself.',
      },
      {
        title: 'A filter is not a tab',
        body: 'A control that narrows the same list, such as All, Open and Closed, is a ToggleGroup or a filter in the ListHeader. Tabs change what the page shows.',
      },
    ],
    replaces: [
      {
        pattern: 'A row of buttons with an underline under the selected one',
        use: ['Tabs', 'TabsNav'],
      },
      {
        pattern: 'Links styled as tabs that keep the selected state in local state',
        use: ['TabsLink'],
      },
    ],
    related: ['page-header', 'toggle-group'],
  },
  {
    id: 'scroll-row',
    title: 'ScrollRow',
    summary:
      'Scroll a one-line row sideways: an edge fade where content is hidden, scroll buttons for a mouse, no scrollbar.',
    sourceStory: 'scroll-row-guidance.stories.tsx',
    components: ['ScrollRow', 'ScrollRowViewport'],
    rules: [
      {
        title: 'Built in where rows scroll',
        body: 'TabsNav, TabsList, ScrollArea, CodeBlock and SecretValue scroll sideways with it already. Use ScrollRow with a ScrollRowViewport for any other row, such as chips or actions that can outgrow a narrow card.',
      },
      {
        title: 'Hide a scrollbar only with the cues',
        body: 'A box that scrolls sideways keeps its scrollbar unless it is a ScrollRow. A ScrollRow hides it because its fade shows that content is hidden and its buttons let a mouse reach it. A touch screen gets the fade and swipes.',
      },
      {
        title: 'The keyboard moves through the items',
        body: 'The scroll buttons are out of the tab order. Put focusable items in the row: a focused item scrolls into view and stops clear of the fade. A row with nothing to focus, such as a row of status chips, gives its ScrollRowViewport tabIndex={0}, role="group" and an aria-label, so the keyboard can scroll it in every browser.',
      },
    ],
    replaces: [
      {
        pattern: 'A row with overflow-x-auto and a hidden scrollbar (no-scrollbar, scrollbar-none)',
        use: ['ScrollRow'],
      },
      {
        pattern: 'Arrow buttons that set scrollLeft on a row of chips or tabs',
        use: ['ScrollRow'],
      },
    ],
    related: ['tabs', 'code-block'],
  },
  {
    id: 'step-indicator',
    title: 'StepIndicator',
    summary:
      'Show where an ordered flow stands: signup, the build and deploy steps of a deployment, a first-run guide.',
    sourceStory: 'step-indicator-guidance.stories.tsx',
    components: ['StepIndicator'],
    rules: [
      {
        title: 'An ordered flow, not a to-do list',
        body: 'Use StepIndicator when the steps go one after the other. Tasks the user ticks off in any order are a Checklist. Events that already happened are a Timeline.',
      },
      {
        title: 'Waiting is current, working is running',
        body: 'A step that waits for the user or a queue is `current`: blue, with no spinner, because it can wait for days. Only a step whose work happens now is `running` and spins. A step where the flow stopped is `failed`; the steps after it stay `upcoming`.',
      },
      {
        title: 'A track for progress, a guide for content',
        body: 'Horizontal for steps that need only a name and a time (signup, deployment steps). Vertical when a step holds content: the actions of the current step, a command, a note.',
      },
      {
        title: 'Numbers when the user moves, icons when the system runs',
        body: 'Use `marker="number"` for a flow the user goes through. Use `marker="icon"` for steps the system runs, where the state says more than the number.',
      },
      {
        title: 'Name the list, keep the states in words',
        body: 'Give the StepIndicator an `aria-label`. Each title is followed by its state in words for screen readers; pass translations through `stateLabels`. Give guide titles `render={<h3 />}` when they belong in the page outline.',
      },
    ],
    replaces: [
      {
        pattern: 'Numbered circles joined by lines for the steps of a flow',
        use: ['StepIndicator'],
      },
    ],
    choices: [
      { choice: 'upcoming', when: 'Not reached yet.' },
      { choice: 'current', when: 'The step the flow is on, waiting for the user or the system.' },
      { choice: 'running', when: 'Work on this step is happening now.' },
      { choice: 'done', when: 'Finished.' },
      { choice: 'failed', when: 'The flow stopped here.' },
    ],
    related: ['checklist', 'timeline', 'progress'],
  },
  {
    id: 'text-link',
    title: 'TextLink',
    summary:
      'Link inside running text, or a small standalone link that must not compete with the actions next to it.',
    sourceStory: 'text-link-guidance.stories.tsx',
    components: ['TextLink'],
    rules: [
      {
        title: 'TextLink in text, ArrowLink at the end of a region, Button for an action',
        body: 'A link inside a sentence, a description or a form hint is a TextLink. A link to more of the same subject at the end of a panel head, card or notice is an ArrowLink. Anything that changes data or opens a dialog is a Button. Do not force `Button variant="link"` to `h-auto p-0` to draw a link in text.',
      },
      {
        title: 'Default tone in a sentence',
        body: 'The default tone is always underlined, so it reads as a link without relying on colour. Use it inside running text. It takes the size, weight and line height of the text around it: do not add a text size to match.',
      },
      {
        title: 'Quiet tone stands alone',
        body: 'The quiet tone is muted and underlined only on hover. Use it for a small standalone link next to more important actions: "Forgot password?", a legal footer. Never inside a sentence, where it looks like plain text.',
      },
      {
        title: 'Another site is external',
        body: 'Set `external` on a link to another site. It opens a new tab with `rel="noopener noreferrer"`, ends with an up-right arrow and tells screen readers it opens a new tab. A page of this app never takes `external`.',
      },
      {
        title: 'A router link goes in render',
        body: 'Pass the router link as `render`. TextLink keeps the link role; never give it `role="button"` or an `onClick` that does not navigate.',
      },
    ],
    choices: [
      { choice: 'default', when: 'A link inside a sentence or a form hint.' },
      { choice: 'quiet', when: 'A small standalone link beside more important actions.' },
    ],
    related: ['arrow-link', 'button'],
  },
  {
    id: 'timeline',
    title: 'Timeline',
    summary:
      'Show what happened to one thing, newest first, as entries on one rail: a tone mark, a sentence and a time.',
    sourceStory: 'timeline-guidance.stories.tsx',
    components: [
      'Timeline',
      'TimelineLink',
      'TimelineMarker',
      'TimelineMeta',
      'TimelineDetail',
      'TimelineGroupHeading',
    ],
    rules: [
      {
        title: 'Events to read, entities to open',
        body: 'Use Timeline for a feed of events about one thing: crashes and restarts of a server, the history of an order. Use ListRow when each line is an entity the user opens, such as a deployment.',
      },
      {
        title: 'Quiet normal, loud abnormal',
        body: 'Most entries stay neutral. Give an entry a tone only for a consequence: success for a deployment that went live, warning for a restart, critical for a failure. When a banner on the page already names the problem, its entries go neutral.',
      },
      {
        title: 'A sentence, then the time',
        body: 'TimelineTitle is one sentence of what happened. TimelineMeta holds a RelativeTime and, when it matters, who did it. Put a note, an amount or a state change in TimelineDetail, never in the sentence.',
      },
      {
        title: 'Icons name the kind, dots mark the minor',
        body: 'Give TimelineMarker an icon for the main kinds of entry (shipped, paid, note). Minor entries keep the dot, so the feed shows its main events at a glance.',
      },
      {
        title: 'One link per entry, over the whole entry',
        body: 'When an entry opens a page, its sentence is a TimelineLink. It covers the whole entry. Buttons in TimelineDetail keep their own click.',
      },
      {
        title: 'Group by day with a heading before each group',
        body: 'Put a TimelineGroupHeading before each day, then that day\'s own Timeline. Only entries added while the page is open take enter="new".',
      },
    ],
    related: ['list-row', 'status-badge', 'date-time'],
  },
  {
    id: 'segmented-control',
    title: 'SegmentedControl',
    summary:
      'Use a SegmentedControl for two to five short options where one is always picked, such as a time range or a list or grid view.',
    sourceStory: 'segmented-control-guidance.stories.tsx',
    components: ['SegmentedControl'],
    rules: [
      {
        title: 'Two to five short options, one always picked',
        body: 'Use a SegmentedControl for a choice that changes the view or a value at once: a time range, a list or grid view, a token lifetime. One SegmentedControlItem per option, with a text label (a string or an element that renders text), an icon and a label, or an icon alone with `iconOnly` and an `aria-label`. It is a radio group: `value` is the picked option itself, not an array, and pressing the picked segment again keeps it.',
      },
      {
        title: 'Name the control',
        body: 'Give the SegmentedControl an `aria-label`, or point `aria-labelledby` at a visible Label.',
      },
      {
        title: 'Full width when it fills a row',
        body: 'When the control spans its container, such as a time range under its label in a card, pass `fullWidth`: the segments share the width equally. Do not stretch it with a width class alone; the segments would keep their own widths.',
      },
      {
        title: 'Panels are Tabs, pages are TabsNav',
        body: 'When each option shows its own panel of content, use Tabs. When each option is a page with its own URL, use TabsNav. More than five options, or labels that do not fit on one row, belong in a Select or a RadioGroup.',
      },
    ],
    replaces: [
      {
        pattern: 'Buttons side by side, where the selected one gets a filled variant',
        use: ['SegmentedControl'],
      },
      {
        pattern:
          'A single-select ToggleGroup with an `onValueChange` guard that stops the picked item from being cleared',
        use: ['SegmentedControl'],
      },
    ],
    related: ['toggle-group', 'tabs', 'choice-card', 'form'],
  },
  {
    id: 'toggle-group',
    title: 'ToggleGroup',
    summary:
      'Use a ToggleGroup for toggles that combine, such as filters by status. A pick of one option is a SegmentedControl.',
    sourceStory: 'toggle-group-guidance.stories.tsx',
    components: ['ToggleGroup', 'Toggle'],
    rules: [
      {
        title: 'Pick one is a SegmentedControl, combine is a ToggleGroup',
        body: 'A ToggleGroup is for options that are on or off on their own: pass `multiple`, such as filters by status. When exactly one option is picked, such as a time range or a list or grid view, use a SegmentedControl: a radio group that keeps its pick. One ToggleGroupItem per option, each with a text label or an `aria-label`.',
      },
      {
        title: 'One option on its own is a Toggle',
        body: 'A single on/off button in a toolbar, such as "Wrap lines", is a Toggle. A setting saved with a form is a Switch or a Checkbox.',
      },
      {
        title: 'Not for navigation',
        body: 'When each option is a page with its own URL, use TabsNav.',
      },
    ],
    replaces: [
      {
        pattern: 'A button that keeps a pressed state in `useState` and swaps its style',
        use: ['Toggle'],
      },
    ],
    related: ['segmented-control', 'tabs', 'button', 'form'],
  },
  {
    id: 'tooltip',
    title: 'Tooltip',
    summary:
      'A tooltip names a control or adds a short hint. Anything longer goes on the page or in a Popover.',
    sourceStory: 'tooltip-guidance.stories.tsx',
    components: ['Tooltip', 'TooltipProvider'],
    rules: [
      {
        title: 'A short hint, at most 320px',
        body: 'A tooltip is a short hint or a label, never wider than 320px. Nothing widens it: a max-w class on TooltipContent is dropped. It holds no values to read in full, no paragraphs and no controls, because nobody can select or click inside it. Put longer content on the page or in a Popover.',
      },
      {
        title: 'One TooltipProvider for the app',
        body: 'Wrap the app in one TooltipProvider. The first tooltip then waits 350ms, so a pointer passing over a trigger opens nothing, and once a tooltip is open the next ones open at once with no animation. Do not set a delay per tooltip. Without a provider every tooltip still waits 350ms, but the next one does not open at once.',
      },
    ],
    related: ['id-chip', 'status-badge'],
  },
] as const satisfies readonly GuidanceEntry[];

type GuidanceId = (typeof uiGuidance)[number]['id'];

// Keyed by the literal id union so lookups are statically checked and never
// `undefined` under noUncheckedIndexedAccess.
export const uiGuidanceById = Object.fromEntries(
  uiGuidance.map((entry) => [entry.id, entry]),
) as Record<string, GuidanceEntry> as Record<GuidanceId, GuidanceEntry>;
