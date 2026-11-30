import { describe, expect, test } from 'bun:test';
import type * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { FormatMessages } from '../../lib/format-messages.ts';
import { FormatProvider } from '../molecules/format-provider.tsx';
import { Breadcrumb, BreadcrumbEllipsis } from './breadcrumb.tsx';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from './carousel.tsx';
import { Combobox, ComboboxChip, ComboboxChips, ComboboxInput } from './combobox.tsx';
import { SidebarProvider, SidebarRail, SidebarTrigger } from './sidebar.tsx';

// Each text: English by default, then FormatProvider `messages`, then the
// component's label prop, which wins. The texts that render in a portal
// (BreadcrumbSearchMenu's search and empty row, CommandDialog's title and
// description) are checked by the Storybook play tests
// (Breadcrumb `SearchMenuMessages`, Command `PaletteMessages`).
type TextCase = {
  name: string;
  english: string;
  messages: FormatMessages;
  translated: string;
  render: (label?: string) => React.ReactElement;
  /** How the text shows in the markup. */
  markup: (text: string) => string;
};

const srOnly = (text: string) => `<span class="sr-only">${text}</span>`;
const ariaLabel = (text: string) => `aria-label="${text}"`;

const cases: TextCase[] = [
  {
    name: 'Breadcrumb aria-label',
    english: 'breadcrumb',
    messages: { breadcrumb: { nav: 'Brotkrumen' } },
    translated: 'Brotkrumen',
    render: (label) => <Breadcrumb aria-label={label} />,
    markup: ariaLabel,
  },
  {
    name: 'Carousel aria-roledescription',
    english: 'carousel',
    messages: { carousel: { region: 'Karussell' } },
    translated: 'Karussell',
    render: (label) => (
      <Carousel aria-roledescription={label}>
        <CarouselContent />
      </Carousel>
    ),
    markup: (text) => `aria-roledescription="${text}"`,
  },
  {
    name: 'CarouselItem aria-roledescription',
    english: 'slide',
    messages: { carousel: { slide: 'Folie' } },
    translated: 'Folie',
    render: (label) => (
      <Carousel>
        <CarouselContent>
          <CarouselItem aria-roledescription={label}>1</CarouselItem>
        </CarouselContent>
      </Carousel>
    ),
    markup: (text) => `role="group" aria-roledescription="${text}"`,
  },
  {
    name: 'BreadcrumbEllipsis label',
    english: 'More',
    messages: { breadcrumb: { more: 'Mehr' } },
    translated: 'Mehr',
    render: (label) => <BreadcrumbEllipsis label={label} />,
    markup: srOnly,
  },
  {
    name: 'ComboboxInput triggerLabel',
    english: 'Open options',
    messages: { combobox: { open: 'Optionen öffnen' } },
    translated: 'Optionen öffnen',
    render: (label) => (
      <Combobox items={['DE']}>
        <ComboboxInput triggerLabel={label} />
      </Combobox>
    ),
    markup: ariaLabel,
  },
  {
    name: 'ComboboxInput clearLabel',
    english: 'Clear',
    messages: { combobox: { clear: 'Leeren' } },
    translated: 'Leeren',
    render: (label) => (
      <Combobox items={['DE']} defaultValue="DE">
        <ComboboxInput showClear clearLabel={label} />
      </Combobox>
    ),
    markup: ariaLabel,
  },
  {
    name: 'ComboboxChip removeLabel',
    english: 'Remove',
    messages: { combobox: { remove: 'Entfernen' } },
    translated: 'Entfernen',
    render: (label) => (
      <Combobox items={['DE']} multiple defaultValue={['DE']}>
        <ComboboxChips>
          <ComboboxChip removeLabel={label}>DE</ComboboxChip>
        </ComboboxChips>
      </Combobox>
    ),
    markup: ariaLabel,
  },
  {
    name: 'CarouselPrevious label',
    english: 'Previous slide',
    messages: { carousel: { previous: 'Vorherige Folie' } },
    translated: 'Vorherige Folie',
    render: (label) => (
      <Carousel>
        <CarouselContent />
        <CarouselPrevious label={label} />
      </Carousel>
    ),
    markup: srOnly,
  },
  {
    name: 'CarouselNext label',
    english: 'Next slide',
    messages: { carousel: { next: 'Nächste Folie' } },
    translated: 'Nächste Folie',
    render: (label) => (
      <Carousel>
        <CarouselContent />
        <CarouselNext label={label} />
      </Carousel>
    ),
    markup: srOnly,
  },
  {
    name: 'SidebarTrigger label',
    english: 'Toggle Sidebar',
    messages: { sidebar: { toggle: 'Seitenleiste umschalten' } },
    translated: 'Seitenleiste umschalten',
    render: (label) => (
      <SidebarProvider>
        <SidebarTrigger label={label} />
      </SidebarProvider>
    ),
    markup: srOnly,
  },
  {
    name: 'SidebarRail label',
    english: 'Toggle Sidebar',
    messages: { sidebar: { toggle: 'Seitenleiste umschalten' } },
    translated: 'Seitenleiste umschalten',
    render: (label) => (
      <SidebarProvider>
        <SidebarRail label={label} />
      </SidebarProvider>
    ),
    markup: (text) => `aria-label="${text}" tabindex="-1" title="${text}"`,
  },
];

describe.each(cases)('$name', ({ english, messages, translated, render, markup }) => {
  test('reads the English text by default', () => {
    expect(renderToStaticMarkup(render())).toContain(markup(english));
  });

  test('reads the text from FormatProvider messages', () => {
    const html = renderToStaticMarkup(<FormatProvider messages={messages}>{render()}</FormatProvider>);
    expect(html).toContain(markup(translated));
    expect(html).not.toContain(markup(english));
  });

  test('the label prop wins over FormatProvider messages', () => {
    const html = renderToStaticMarkup(<FormatProvider messages={messages}>{render('Eigener Text')}</FormatProvider>);
    expect(html).toContain(markup('Eigener Text'));
    expect(html).not.toContain(translated);
  });
});
