import { describe, expect, test } from 'bun:test';
import type * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { defaultMessages, type FormatMessages } from '../../lib/format-messages.ts';
import { Button } from '../atoms/button.tsx';
import {
  Pagination,
  PaginationEllipsis,
  PaginationNext,
  PaginationPrevious,
} from '../atoms/pagination.tsx';
import { Spinner } from '../atoms/spinner.tsx';
import { AnonymizedToken } from './anonymized-token.tsx';
import {
  Checklist,
  ChecklistStep,
  ChecklistStepAction,
  ChecklistStepLabel,
} from './checklist/checklist.tsx';
import { DatePicker } from './date-picker.tsx';
import { DateRangePicker } from './date-range-picker.tsx';
import { DateTimePicker } from './date-time-picker.tsx';
import { FileDropzone } from './file-dropzone.tsx';
import { FormatProvider } from './format-provider.tsx';
import { IdChip } from './id-chip.tsx';
import { IssuedSecret, IssuedSecretFooter, type IssuedSecretGuard } from './issued-secret.tsx';
import { MultiSelect } from './multi-select.tsx';
import { SecretValue } from './secret-value.tsx';
import { SkipLink } from './skip-link.tsx';
import { ErrorState } from './state-views/error-state.tsx';

// Each text: English by default, then FormatProvider `messages`, then the
// component's own prop, which wins. ConfirmDialog's buttons render in a
// portal: the Storybook play test `Molecules/ConfirmDialog` `Messages` checks
// them. SecretValue's copy texts and load error, and FileDropzone's drag
// prompt, show only after an interaction.

type TextCase = {
  name: string;
  english: string;
  messages: FormatMessages;
  translated: string;
  /** Renders with the component's own text, or without one. */
  render: (own?: string) => React.ReactElement;
};

const guard = (state: Partial<IssuedSecretGuard> = {}): IssuedSecretGuard => ({
  copied: false,
  warned: false,
  markCopied: () => {},
  requestClose: () => {},
  closeAnyway: () => {},
  onOpenChange: () => {},
  ...state,
});

const steps = (done: boolean[]) =>
  done.map((isDone, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
    <ChecklistStep key={index} id={`s${index}`} done={isDone}>
      <ChecklistStepLabel>Step {index}</ChecklistStepLabel>
      <ChecklistStepAction>
        <Button size="sm">Do it</Button>
      </ChecklistStepAction>
    </ChecklistStep>
  ));

const cases: TextCase[] = [
  {
    name: 'AnonymizedToken obscuredLabel',
    english: '>Partially obscured token<',
    messages: { anonymizedToken: { obscured: 'Teilweise verdeckter Token' } },
    translated: '>Teilweise verdeckter Token<',
    render: (own) => <AnonymizedToken value="tok_1234567890abcdef" obscuredLabel={own} />,
  },
  {
    name: 'AnonymizedToken copyLabel',
    english: 'aria-label="Copy token"',
    messages: { anonymizedToken: { copy: 'Token kopieren' } },
    translated: 'aria-label="Token kopieren"',
    render: (own) => <AnonymizedToken value="tok_1234567890abcdef" copyLabel={own} />,
  },
  {
    name: 'Checklist dismissLabel',
    english: 'aria-label="Dismiss checklist"',
    messages: { checklist: { dismiss: 'Checkliste schließen' } },
    translated: 'aria-label="Checkliste schließen"',
    render: (own) => (
      <Checklist title="Setup" onDismiss={() => {}} dismissLabel={own}>
        {steps([true])}
      </Checklist>
    ),
  },
  {
    name: 'Checklist completedLabel',
    english: '>Completed<',
    messages: { checklist: { completed: 'Erledigt' } },
    translated: '>Erledigt<',
    render: (own) => (
      <Checklist title="Setup" completedLabel={own}>
        {steps([true, false])}
      </Checklist>
    ),
  },
  {
    name: 'Checklist stepDoneLabel',
    english: ', done',
    messages: { checklist: { stepDone: 'fertig' } },
    translated: ', fertig',
    render: (own) => (
      <Checklist title="Setup" stepDoneLabel={own}>
        {steps([true, false])}
      </Checklist>
    ),
  },
  {
    name: 'Checklist stepOpenLabel',
    english: ', not done',
    messages: { checklist: { stepOpen: 'offen' } },
    translated: ', offen',
    render: (own) => (
      <Checklist title="Setup" stepOpenLabel={own}>
        {steps([true, false])}
      </Checklist>
    ),
  },
  {
    name: 'Checklist formatCount',
    english: 'aria-valuetext="1 of 2"',
    messages: { checklist: { count: '{done} von {total}' } },
    translated: 'aria-valuetext="1 von 2"',
    render: (own) => (
      <Checklist
        title="Setup"
        formatCount={own === undefined ? undefined : (done) => `${own} ${done}`}
      >
        {steps([true, false])}
      </Checklist>
    ),
  },
  {
    name: 'DatePicker placeholder',
    english: 'Pick a date',
    messages: { datePicker: { placeholder: 'Datum wählen' } },
    translated: 'Datum wählen',
    render: (own) => <DatePicker placeholder={own} />,
  },
  {
    name: 'DateRangePicker placeholder',
    english: 'Pick a date range',
    messages: { dateRangePicker: { placeholder: 'Zeitraum wählen' } },
    translated: 'Zeitraum wählen',
    render: (own) => <DateRangePicker placeholder={own} />,
  },
  {
    name: 'DateTimePicker placeholder',
    english: 'Pick a date and time',
    messages: { dateTimePicker: { placeholder: 'Datum und Uhrzeit wählen' } },
    translated: 'Datum und Uhrzeit wählen',
    render: (own) => <DateTimePicker placeholder={own} />,
  },
  {
    name: 'ErrorState title',
    english: 'Something went wrong',
    messages: { errorState: { title: 'Etwas ist schiefgelaufen' } },
    translated: 'Etwas ist schiefgelaufen',
    render: (own) => <ErrorState title={own} />,
  },
  {
    name: 'ErrorState retryLabel',
    english: 'Try again',
    messages: { errorState: { retry: 'Erneut versuchen' } },
    translated: 'Erneut versuchen',
    render: (own) => <ErrorState onRetry={() => {}} retryLabel={own} />,
  },
  {
    name: 'FileDropzone label',
    english: 'Upload files',
    messages: { fileDropzone: { label: 'Dateien hochladen' } },
    translated: 'Dateien hochladen',
    render: (own) => <FileDropzone label={own} />,
  },
  {
    name: 'FileDropzone emptyLabel',
    english: 'Drag and drop files here, or choose files',
    messages: { fileDropzone: { empty: 'Dateien hierher ziehen' } },
    translated: 'Dateien hierher ziehen',
    render: (own) => <FileDropzone emptyLabel={own} />,
  },
  {
    name: 'IdChip copyLabel',
    english: 'aria-label="Copy 9f2c4e1"',
    messages: { idChip: { copy: 'Kopieren' } },
    translated: 'aria-label="Kopieren 9f2c4e1"',
    render: (own) => <IdChip value="9f2c4e1" copyLabel={own} />,
  },
  {
    name: 'IssuedSecret copyLabel',
    english: 'Copy API key',
    messages: { issuedSecret: { copy: '{secret} kopieren' } },
    translated: 'API key kopieren',
    render: (own) => (
      <IssuedSecret guard={guard()} secretName="API key" value="vk_1" copyLabel={own} />
    ),
  },
  {
    name: 'IssuedSecret notice',
    english: 'You can copy the API key only now.',
    messages: { issuedSecret: { notice: 'Den {secret} nur jetzt kopieren.' } },
    translated: 'Den API key nur jetzt kopieren.',
    render: (own) => (
      <IssuedSecret guard={guard()} secretName="API key" value="vk_1" notice={own} />
    ),
  },
  {
    name: 'IssuedSecret warningTitle',
    english: 'The API key is not copied',
    messages: { issuedSecret: { warningTitle: 'Der {secret} ist nicht kopiert' } },
    translated: 'Der API key ist nicht kopiert',
    render: (own) => (
      <IssuedSecret
        guard={guard({ warned: true })}
        secretName="API key"
        value="vk_1"
        warningTitle={own}
      />
    ),
  },
  {
    name: 'IssuedSecret warningDescription',
    english: 'You cannot copy it after you close.',
    messages: { issuedSecret: { warningDescription: 'Nach dem Schließen nicht mehr kopierbar.' } },
    translated: 'Nach dem Schließen nicht mehr kopierbar.',
    render: (own) => (
      <IssuedSecret
        guard={guard({ warned: true })}
        secretName="API key"
        value="vk_1"
        warningDescription={own}
      />
    ),
  },
  {
    name: 'IssuedSecretFooter doneLabel',
    english: '>Done</button>',
    messages: { issuedSecret: { done: 'Fertig' } },
    translated: '>Fertig</button>',
    render: (own) => <IssuedSecretFooter guard={guard()} doneLabel={own} />,
  },
  {
    name: 'IssuedSecretFooter closeAnywayLabel',
    english: '>Close without copying</button>',
    messages: { issuedSecret: { closeAnyway: 'Ohne Kopieren schließen' } },
    translated: '>Ohne Kopieren schließen</button>',
    render: (own) => <IssuedSecretFooter guard={guard({ warned: true })} closeAnywayLabel={own} />,
  },
  {
    name: 'MultiSelect placeholder',
    english: 'Select…',
    messages: { multiSelect: { placeholder: 'Auswählen…' } },
    translated: 'Auswählen…',
    render: (own) => <MultiSelect<string> items={['Apple']} placeholder={own} />,
  },
  {
    name: 'SecretValue hiddenLabel',
    english: '>Hidden value<',
    messages: { secretValue: { hidden: 'Verborgener Wert' } },
    translated: '>Verborgener Wert<',
    render: (own) => <SecretValue loadValue={async () => 'x'} hiddenLabel={own} />,
  },
  {
    name: 'SecretValue showLabel',
    english: 'aria-label="Show value"',
    messages: { secretValue: { show: 'Wert anzeigen' } },
    translated: 'aria-label="Wert anzeigen"',
    render: (own) => <SecretValue loadValue={async () => 'x'} showLabel={own} />,
  },
  {
    name: 'SkipLink children',
    english: '>Skip to main content</a>',
    messages: { skipLink: { label: 'Zum Inhalt springen' } },
    translated: '>Zum Inhalt springen</a>',
    render: (own) => <SkipLink>{own}</SkipLink>,
  },
  {
    name: 'Spinner aria-label',
    english: 'aria-label="Loading"',
    messages: { spinner: { loading: 'Lädt' } },
    translated: 'aria-label="Lädt"',
    render: (own) => <Spinner aria-label={own} />,
  },
  {
    name: 'Pagination aria-label',
    english: 'aria-label="pagination"',
    messages: { pagination: { nav: 'Seiten' } },
    translated: 'aria-label="Seiten"',
    render: (own) => <Pagination aria-label={own} />,
  },
  {
    name: 'PaginationPrevious text',
    english: '>Previous</span>',
    messages: { pagination: { previousText: 'Zurück' } },
    translated: '>Zurück</span>',
    render: (own) => <PaginationPrevious href="#" text={own} />,
  },
  {
    name: 'PaginationPrevious aria-label',
    english: 'aria-label="Go to previous page"',
    messages: { pagination: { previous: 'Zur vorherigen Seite' } },
    translated: 'aria-label="Zur vorherigen Seite"',
    render: (own) => <PaginationPrevious href="#" aria-label={own} />,
  },
  {
    name: 'PaginationNext text',
    english: '>Next</span>',
    messages: { pagination: { nextText: 'Weiter' } },
    translated: '>Weiter</span>',
    render: (own) => <PaginationNext href="#" text={own} />,
  },
  {
    name: 'PaginationNext aria-label',
    english: 'aria-label="Go to next page"',
    messages: { pagination: { next: 'Zur nächsten Seite' } },
    translated: 'aria-label="Zur nächsten Seite"',
    render: (own) => <PaginationNext href="#" aria-label={own} />,
  },
  {
    name: 'PaginationEllipsis label',
    english: '>More pages</span>',
    messages: { pagination: { more: 'Weitere Seiten' } },
    translated: '>Weitere Seiten</span>',
    render: (own) => <PaginationEllipsis label={own} />,
  },
];

describe.each(cases)('$name', ({ english, messages, translated, render }) => {
  test('reads the English text by default', () => {
    expect(renderToStaticMarkup(render())).toContain(english);
  });

  test('reads the text from FormatProvider messages', () => {
    const html = renderToStaticMarkup(
      <FormatProvider messages={messages}>{render()}</FormatProvider>,
    );
    expect(html).toContain(translated);
    expect(html).not.toContain(english);
  });

  test('the own text wins over FormatProvider messages', () => {
    const html = renderToStaticMarkup(
      <FormatProvider messages={messages}>{render('Eigen')}</FormatProvider>,
    );
    expect(html).toContain('Eigen');
    expect(html).not.toContain(translated);
  });
});

// Texts that show only after an interaction or in a portal: their English
// stays as it was. The Storybook `Messages` stories of ConfirmDialog,
// SecretValue and DataTable check the `messages` and prop order for most of them.
describe('English defaults of the interaction-only texts', () => {
  test('keep their English texts', () => {
    expect(defaultMessages.anonymizedToken.preview).toBe('Partially visible token');
    expect(defaultMessages.anonymizedToken.copied).toBe('Token copied');
    expect(defaultMessages.idChip.copied).toBe('Copied');
    expect(defaultMessages.issuedSecret.copied).toBe('Copied');
    expect(defaultMessages.issuedSecret.fallbackDescription).toBe(
      'The clipboard is not available. Select the {secret} and copy it by hand.',
    );
    expect(defaultMessages.secretValue.copied).toBe('Value copied');
    expect(defaultMessages.secretValue.hide).toBe('Hide value');
    expect(defaultMessages.secretValue.loadError).toBe("Couldn't load the value.");
    expect(defaultMessages.fileDropzone.drag).toBe('Drop files to add them');
    expect(defaultMessages.checklist.announcement).toBe('{done} of {total} steps done');
    expect(defaultMessages.confirmDialog.confirm).toBe('Confirm');
    expect(defaultMessages.confirmDialog.cancel).toBe('Cancel');
    expect(defaultMessages.dataTable.selectAllOnPage).toBe('Select all on this page');
    expect(defaultMessages.dataTable.clearPageSelection).toBe('Clear selection on this page');
    expect(defaultMessages.dataTable.columnsHeading).toBe('Toggle columns');
    expect(defaultMessages.breadcrumb.search).toBe('Find {label}…');
    expect(defaultMessages.breadcrumb.empty).toBe('No results.');
    expect(defaultMessages.command.title).toBe('Command Palette');
    expect(defaultMessages.command.description).toBe('Search for a command to run...');
  });
});
