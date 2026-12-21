import type { TestRunnerConfig } from '@storybook/test-runner';
import { getStoryContext } from '@storybook/test-runner';
import { type getAxeResults, injectAxe } from 'axe-playwright';

// Violations at these impact levels fail the build. `minor`/`moderate` findings
// are logged but non-blocking, matching axe-core's own severity scale.
const BLOCKING_IMPACTS = new Set(['serious', 'critical']);
const THEMES = ['light', 'dark'] as const;

declare global {
  interface Window {
    /** The axe instance that `preVisit` injected into this page. */
    __a11yGateAxe?: {
      run: (
        context: Parameters<typeof getAxeResults>[1],
        options: Parameters<typeof getAxeResults>[2],
      ) => ReturnType<typeof getAxeResults>;
      /** axe-core sets this while a run is in progress. */
      _running?: boolean;
    };
  }
}

const config: TestRunnerConfig = {
  async preVisit(page) {
    // The test-runner renders all stories of a file in one page, so reuse the
    // axe that this hook injected there earlier. A new page (the next file, or
    // a retry after a navigation) has none yet. The scan never uses a global
    // `axe` from another source. An instance that is still busy with a scan
    // that timed out would refuse to run, so inject a new one in its place.
    const injected = await page.evaluate(
      () => typeof window.__a11yGateAxe?.run === 'function' && !window.__a11yGateAxe._running,
    );
    if (!injected) {
      await injectAxe(page);
      await page.evaluate(() => {
        window.__a11yGateAxe = window.axe;
      });
    }
  },
  async postVisit(page, context) {
    const storyContext = await getStoryContext(page, context);

    // Opt a story out via `parameters.a11y.skip` in its meta or story export.
    // See docs/testing.md for when this is an acceptable escape hatch.
    if (storyContext.parameters?.a11y?.skip) {
      return;
    }

    // Scan every story in both themes. The themes addon toggles the `dark`
    // class on <html>, so set the same class here, then wait for the color
    // transitions to finish before axe reads the computed colors.
    const failures: string[] = [];
    for (const theme of THEMES) {
      await page.evaluate(async (dark) => {
        document.documentElement.classList.toggle('dark', dark);
        // Only transitions: infinite animations such as spinners never finish.
        const transitions = document
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition);
        await Promise.allSettled(transitions.map((transition) => transition.finished));
      }, theme === 'dark');

      // Return only the violations from the page. The full axe result also
      // holds every pass, which is large and is not read here.
      const violations = await page.evaluate(async (options) => {
        const axe = window.__a11yGateAxe;
        if (!axe) {
          throw new Error('The axe that preVisit injects is missing from the page.');
        }
        const results = await axe.run('#storybook-root', {
          resultTypes: ['violations'],
          ...options,
        });
        return results.violations;
      }, storyContext.parameters?.a11y?.config);
      const blocking = violations.filter((violation) =>
        BLOCKING_IMPACTS.has(violation.impact ?? ''),
      );
      failures.push(
        ...blocking.map(
          (violation) =>
            `- [${theme}] [${violation.impact}] ${violation.id}: ${violation.help} (${violation.nodes.length} node(s)) — ${violation.helpUrl}`,
        ),
      );
    }

    if (failures.length === 0) {
      return;
    }

    const details = failures.join('\n');

    throw new Error(
      `Accessibility violations in "${context.title} > ${context.name}":\n${details}`,
    );
  },
};

export default config;
