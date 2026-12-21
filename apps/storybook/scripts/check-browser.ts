// Checks that this host can run the a11y scan without the Playwright system
// packages: fontconfig finds a Latin system font, and the Chromium headless
// shell that the test runner uses starts and renders a page. Exits 1 if a check
// fails. See docs/testing.md#ci.
import { chromium } from '@playwright/test';

try {
  const fonts = Bun.spawnSync(['fc-list', ':lang=en', 'family']);
  if (!fonts.success || fonts.stdout.toString().trim() === '') {
    throw new Error('fontconfig finds no Latin system font');
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<p>Aa</p>');
  await page.locator('p').screenshot();
  await browser.close();
} catch (error) {
  console.error(`check-browser: ${error}`);
  process.exit(1);
}
console.log('check-browser: Chromium starts and renders with a system font');
