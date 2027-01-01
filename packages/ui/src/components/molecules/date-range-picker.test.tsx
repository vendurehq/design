import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

import { DateRangePicker } from './date-range-picker.tsx';

test('applies the requested direction to the formatted range in an RTL layout', () => {
  const html = renderToStaticMarkup(
    <div dir="rtl">
      <DateRangePicker value={{ from: '2026-12-01', to: '2026-12-15' }} valueDirection="ltr" />
    </div>,
  );

  expect(html).toMatch(/<span[^>]*dir="ltr"[^>]*>[^<]+<\/span>/);
});

test('lets the translated placeholder inherit the surrounding direction', () => {
  const html = renderToStaticMarkup(
    <div dir="rtl">
      <DateRangePicker placeholder="בחירת טווח תאריכים" valueDirection="ltr" />
    </div>,
  );

  expect(html).toContain('בחירת טווח תאריכים');
  expect(html).not.toContain('dir="ltr"');
});
