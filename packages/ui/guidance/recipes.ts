import type { ScreenRecipe } from './types.ts';

// The standalone example of each recipe is `stories/recipes/<id>.tsx`.
export const screenRecipes = [
  {
    id: 'collection-list',
    title: 'Collection/list page',
    purpose: 'Find, filter, inspect, and act on a collection of domain records.',
    invariants: [
      'Put page identity and the single create/import primary action in the page header.',
      'Prefer DataTable when sorting, filtering, selection, pagination, and column state must coordinate.',
      'Keep URL state, fetching, permissions, and persistence in the consumer.',
      'Render LoadingState while the query is in flight, ErrorState on failure, a first-run EmptyState when nothing exists, and a filtered EmptyState when the query hides existing records.',
      'Use a scenario illustration only for the whole empty region; never repeat it in rows.',
    ],
    dashboardIntent: [
      'Map page identity, the collection region, and responsive width to the current page-layout primitives exported by the installed Dashboard package.',
      'Use the Dashboard-exported table and page-action APIs so filtering, navigation, and action placement remain native to the host.',
      'Keep query state and domain behavior in the extension while following the shared loading, failure, and empty-state decisions.',
    ],
  },
  {
    id: 'entity-detail-edit',
    title: 'Entity detail/edit page',
    purpose: 'Understand one entity, edit its fields, and perform consequential actions.',
    invariants: [
      'Use the entity name as the page title and place identity or state beside it, never controls.',
      'Keep one primary save or next-step action; move secondary actions down or into overflow.',
      'Group editable fields by user task rather than database shape.',
      'Use DescriptionList for read-only facts and Field composition for editable values.',
      'Keep destructive actions outside the normal save path and confirm only when the consequence earns interruption.',
      'Render the detail region through explicit loading, error, not-found, and permission states.',
    ],
    dashboardIntent: [
      'Map the main editing region and supporting metadata to the current Dashboard page-layout regions instead of recreating a standalone shell.',
      'Use the form, save-action, permission, and navigation APIs exposed by the installed Dashboard package.',
      'Keep destructive actions separate from the routine Dashboard save path and preserve the shared state handling.',
    ],
  },
  {
    id: 'create-form',
    title: 'Create/form page',
    purpose: 'Guide a user through entering and validating a new domain object.',
    invariants: [
      'Use a task-oriented title such as Create product only when the page is genuinely a creation flow.',
      'Keep fields in a short, natural workflow and disclose optional or advanced sections progressively.',
      'Use visible labels, stable descriptions, actionable errors, and matching Field/control invalid state.',
      'Keep form-state plumbing host-owned: dashboard form APIs for extensions and the existing library for standalone apps.',
      'Place a neutral cancel before the single primary submit action; preserve values and prevent duplicate submission while pending.',
    ],
    dashboardIntent: [
      'Use the installed Dashboard package’s current creation-page, form, validation, and navigation conventions.',
      'Place fields in the host-owned page layout and register submit or cancel actions through the supported Dashboard extension APIs.',
      'Preserve the shared field anatomy, validation, pending-submission, and action-hierarchy rules.',
    ],
  },
  {
    id: 'dashboard-overview',
    title: 'Dashboard/overview page',
    purpose: 'Orient the user with a small number of high-value metrics and next actions.',
    invariants: [
      'Start with the page purpose, not a wall of equally weighted cards.',
      'Use only a few StatCards for page-framing KPIs; use charts for shape over time and inline facts for local context.',
      'Every delta states its comparison window and maps tone by consequence rather than arrow direction.',
      'Use sections with descriptive headings and keep the single primary action in the page header.',
      'Give each data region its own loading, empty, and error handling without repeating whole-view illustrations.',
    ],
    dashboardIntent: [
      'Map key metrics, primary activity, and attention regions to the current Dashboard page-layout primitives.',
      'Use metric, chart, action, and async-state components exported by the installed Dashboard package when available.',
      'Keep each data region independently stateful while preserving the shared hierarchy and comparison-context rules.',
    ],
  },
  {
    id: 'settings',
    title: 'Settings page',
    purpose: 'Organize durable configuration into understandable sections with safe save behavior.',
    invariants: [
      'Group settings by user goal and consequence, not by the backing configuration object.',
      'Keep section titles and descriptions stable so users can scan before editing.',
      'Use Field composition for editable settings and DescriptionList for inherited or read-only values.',
      'Clarify whether save applies per section or to the whole page; never mix both models silently.',
      'Separate destructive resets, disconnects, and removals from routine saving and confirm only consequential outcomes.',
    ],
    dashboardIntent: [
      'Map settings groups and supporting scope information to the installed Dashboard package’s current page-layout regions.',
      'Use Dashboard-owned form and save conventions, choosing either section-level or page-level persistence consistently.',
      'Keep destructive settings actions outside the routine save path and preserve host navigation behavior.',
    ],
  },
] as const satisfies readonly ScreenRecipe[];
