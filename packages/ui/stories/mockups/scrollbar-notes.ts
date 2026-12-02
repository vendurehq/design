import type { Part, ScrollbarOption } from './scrollbar-options.tsx';

/** `yes`: works with no change to the component. `change`: the component must change first. */
type Fit = 'yes' | 'change' | 'no';
type Note = [Fit, string];

const same: Note = ['yes', 'Option 1 applies here. No change to the component.'];

/** What each option does to each component. Checked in this preview. */
export const NOTES: Record<Part, Record<ScrollbarOption, Note>> = {
  page: {
    today: ['yes', 'A wide grey bar with a mouse.'],
    standard: ['yes', 'Thin and in our colour. Still a real system bar.'],
    webkit: ['yes', 'Our shape. Always takes 10px, with a trackpad too.'],
    'scroll-area': ['change', 'The app frame must wrap its page. Code that scrolls the page must then scroll the inner box.'],
    hidden: ['no', 'Do not do this. People drag the page bar and read the page length from it.'],
    mix: same,
  },
  sidebar: {
    today: ['yes', 'The bar is hidden already, and nothing shows that there is more.'],
    standard: ['change', 'Shows a bar only after we remove the class that hides it. The bar takes 11px from the items.'],
    webkit: ['change', 'Shows a bar only after we remove the class that hides it. The bar takes 10px from the items.'],
    'scroll-area': ['change', 'The sidebar must wrap its items. The item width stays the same.'],
    hidden: ['yes', 'As today, plus the fade.'],
    mix: ['change', 'ScrollArea: a thumb to drag, and the items keep their width.'],
  },
  table: {
    today: ['yes', 'A bar below the last row. The cut column fades already.'],
    standard: ['yes', 'A thin bar below the last row, and the fade stays.'],
    webkit: ['yes', 'Our shape below the last row, and the fade stays.'],
    'scroll-area': ['change', 'Table scrolls by itself today. It would lose its fade and the edge of a pinned column until we rebuild both.'],
    hidden: ['no', 'The fade is there, but a mouse without a sideways wheel has nothing to drag.'],
    mix: same,
  },
  list: {
    today: ['yes', 'The bar takes space from the rows.'],
    standard: ['yes', 'A thin bar. It still takes 11px with a mouse.'],
    webkit: ['yes', 'Our shape. Always takes 10px.'],
    'scroll-area': ['yes', 'The bar lies over the rows and moves nothing.'],
    hidden: ['no', 'Long list, no thumb to drag, no sign of the length.'],
    mix: ['yes', 'ScrollArea: the bar moves nothing.'],
  },
  dialog: {
    today: ['yes', 'The bar runs over the full height, next to the title too.'],
    standard: ['yes', 'A thin bar over the full height.'],
    webkit: ['yes', 'Our shape over the full height.'],
    'scroll-area': ['change', 'Only the body scrolls, which looks best. Dialog and Sheet need a body part for it.'],
    hidden: ['no', 'A form without a bar hides fields. The fade also needs a body part.'],
    mix: ['yes', 'Option 1 now. A ScrollArea body is a good later step.'],
  },
  menu: {
    today: ['yes', 'The bar takes space from the items.'],
    standard: ['yes', 'A thin bar inside the popup. Works in popups because the rule is on the whole page.'],
    webkit: ['yes', 'Our shape inside the popup.'],
    'scroll-area': ['change', 'The menu must wrap its items. Arrow keys still scroll.'],
    hidden: ['change', 'The menu must wrap its items. Fine for a menu where arrow keys and typing find the item.'],
    mix: same,
  },
  select: {
    today: ['yes', 'No bar when the list opens over its field: an arrow at the edge shows that there is more. A bar shows only when the list opens beside the field.'],
    standard: ['yes', 'As today. The bar beside the field is thin and in our colour.'],
    webkit: ['yes', 'As today. The bar beside the field has our shape.'],
    'scroll-area': ['change', 'The arrow at the edge is gone, because Select no longer scrolls by itself.'],
    hidden: ['yes', 'It does this already, with an arrow instead of a fade.'],
    mix: ['yes', 'As today, with option 1 for the case beside the field.'],
  },
  combobox: {
    today: ['yes', 'The bar is hidden already, and nothing shows that there is more.'],
    standard: ['change', 'Shows a bar only after we remove the class that hides it.'],
    webkit: ['change', 'Shows a bar only after we remove the class that hides it.'],
    'scroll-area': ['change', 'The list must move its scroll to the ScrollArea.'],
    hidden: ['yes', 'As today, plus the fade. Typing is the main way to find an option.'],
    mix: ['yes', 'No bar, plus the fade.'],
  },
  command: {
    today: ['yes', 'The bar is hidden already, and nothing shows that there is more.'],
    standard: ['change', 'Shows a bar only after we remove the class that hides it.'],
    webkit: ['change', 'Shows a bar only after we remove the class that hides it.'],
    'scroll-area': ['change', 'The list must move its scroll to the ScrollArea. Its height animation must move too.'],
    hidden: ['yes', 'As today, plus the fade. Typing and arrow keys reach every item.'],
    mix: ['yes', 'No bar, plus the fade.'],
  },
  textarea: {
    today: ['yes', 'The browser draws it inside the field.'],
    standard: ['yes', 'Thin and in our colour.'],
    webkit: ['yes', 'Our shape. Always takes 10px.'],
    'scroll-area': ['no', 'Not possible: a text field scrolls its own text. It keeps option 1.'],
    hidden: ['no', 'Not possible: the fade would fade the field itself. It keeps option 1.'],
    mix: same,
  },
  code: {
    today: ['yes', 'Uses ScrollArea already. No option changes it.'],
    standard: ['yes', 'Uses ScrollArea already. No option changes it.'],
    webkit: ['yes', 'Uses ScrollArea already. No option changes it.'],
    'scroll-area': ['yes', 'Uses ScrollArea already.'],
    hidden: ['yes', 'Keeps its ScrollArea: long lines need a thumb.'],
    mix: ['yes', 'Keeps its ScrollArea.'],
  },
  tabs: {
    today: ['yes', 'With a mouse, the bar takes 15px of a 36px strip.'],
    standard: ['no', 'It fits, but a bar in a 36px strip sits on the labels.'],
    webkit: ['no', 'The same bar on the labels, with a trackpad too.'],
    'scroll-area': ['change', 'The strip must be wrapped. The bar lies over the active line.'],
    hidden: ['yes', 'The best fit: Tab reaches every section and scrolls it into view.'],
    mix: ['yes', 'No bar, plus the fade.'],
  },
};
