// Measures the time from a real click on Back to the first frame that shows the
// list again, for the ReturnToList example and its regression. It sets no limit
// and never fails on a slow result. The samples and the Playwright traces go to
// test-results/ (git-ignored). See "Navigation timing" in docs/testing.md.
//
//   bun scripts/measure-return.ts [--url http://127.0.0.1:6006] [--samples 20]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://127.0.0.1:6006' },
    samples: { type: 'string', default: '20' },
  },
});
const count = Number(values.samples);
if (!Number.isInteger(count) || count < 1) throw new Error('--samples must be a positive integer');

const STORIES = {
  example: 'patterns-loading-save-and-recovery--return-to-list',
  regression: 'patterns-loading-save-and-recovery-regressions--slow-return',
};
const LATENCY = '400';
const output = path.resolve(import.meta.dirname, '../test-results/measure-return');
mkdirSync(output, { recursive: true });

const browser = await chromium.launch();
const results: Record<string, object> = {};
try {
  for (const [name, story] of Object.entries(STORIES)) {
    const context = await browser.newContext();
    await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();
    await page.goto(`${values.url}/iframe.html?id=${story}&viewMode=story`);
    await page.getByLabel('Server latency').selectOption(LATENCY);
    const samples: number[] = [];
    for (let i = 0; i < count; i++) {
      const row = page.getByRole('link', { name: 'V-1025' });
      await row.click();
      await page.getByRole('heading', { name: 'Order V-1025' }).waitFor();
      await page.evaluate(() => {
        const state = window as unknown as { returnTime?: Promise<number> };
        state.returnTime = new Promise((resolve) => {
          addEventListener(
            'click',
            (event) => {
              const frame = () => {
                if (!document.querySelector('[role=list][aria-label=Orders]')) {
                  requestAnimationFrame(frame);
                  return;
                }
                // A task after this frame runs when the browser has drawn it.
                requestAnimationFrame(() => {
                  const { port1, port2 } = new MessageChannel();
                  port1.onmessage = () => resolve(performance.now() - event.timeStamp);
                  port2.postMessage(null);
                });
              };
              requestAnimationFrame(frame);
            },
            { capture: true, once: true },
          );
        });
      });
      await page.getByRole('button', { name: 'Back' }).click();
      samples.push(
        await page.evaluate(
          () => (window as unknown as { returnTime: Promise<number> }).returnTime,
        ),
      );
      // The refresh must end, or the next return starts no request.
      await page.locator('[aria-busy=false]').waitFor();
    }
    await context.tracing.stop({ path: path.join(output, `${name}.zip`) });
    await context.close();

    const sorted = samples.toSorted((a, b) => a - b);
    const at = (share: number) => Math.round(sorted[Math.ceil(share * count) - 1] ?? 0);
    const summary = { min: at(1 / count), median: at(0.5), p95: at(0.95), max: at(1) };
    results[name] = { story, ...summary, samples };
    console.log(`${name}: ${JSON.stringify(summary)} ms, ${count} samples`);
  }
} finally {
  await browser.close();
}

const file = path.join(output, 'samples.json');
writeFileSync(
  file,
  `${JSON.stringify({ browser: browser.version(), serverLatency: Number(LATENCY), results }, null, 2)}\n`,
);
console.log(`Samples and traces: ${output}`);
