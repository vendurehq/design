import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

// The overlay and the popup render in a portal, which server markup does not
// draw, so this reads the source. The play tests in
// stories/overlay-interactions.stories.tsx hit test the closing overlays in a
// browser.
test.each([
  ['dialog.tsx', 'DialogOverlay'],
  ['alert-dialog.tsx', 'AlertDialogOverlay'],
  ['sheet.tsx', 'SheetOverlay'],
])('%s: only the closing overlay takes no clicks', (file, overlay) => {
  const code = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
  const [body] = code.slice(code.indexOf(`function ${overlay}(`)).split('\n}\n');
  expect(body).toContain('data-ending-style:pointer-events-none');
  // The popup keeps its area: a second click must not reach the page under it.
  expect(code.match(/data-ending-style:pointer-events-none/g)).toHaveLength(1);
});
