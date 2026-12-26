import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

// The overlay and the popup render in a portal, which server markup does not
// draw, so this reads the source. The play tests in
// stories/overlay-interactions.stories.tsx hit test the closing overlays in a
// browser.
test.each(['dialog.tsx', 'alert-dialog.tsx', 'sheet.tsx'])(
  '%s: the closing overlay and popup take no clicks',
  (file) => {
    const code = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    expect(code.match(/data-ending-style:pointer-events-none/g)).toHaveLength(2);
  },
);
