/**
 * Resolves two frames after the call. A `play` function can start before React
 * has run the effects of the first render: it runs them after the paint. Wait
 * for this before the first hover of a trigger that adds its listeners in an
 * effect.
 */
export function afterEffects(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}
