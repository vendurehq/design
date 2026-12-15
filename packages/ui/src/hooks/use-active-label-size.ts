import * as React from 'react';

type Size = { width: number; height: number };
/** The label a swap last showed: its place, its text and its size then. */
type Seen = { active: number; text: string; size: Size };

/**
 * Eases a label swap to the size of its active label when that label is
 * replaced. Put `refs.current[index]` on each label. Their parent is the swap,
 * whose CSS names the transition of `width` and `height`.
 *
 * At rest the swap has no size of its own: CSS sizes it to the active label
 * (the other labels are out of the flow). So a change that replaces no label
 * (a text size, a web font that arrives, less room) applies in the frame it
 * happens, with nothing to ease and nothing to measure. Only while a swap
 * runs does the hook set `width` and `height`: from the size of the label
 * that left to the size of the new one, then it clears them.
 *
 * A label is replaced when `active` changes, or when its text does at the
 * same index. `key` names that text; without it, the rendered text counts.
 *
 * With `natural`, the width is the label's full text width, also while the
 * label is cut with an ellipsis: its container decides how much shows.
 */
export function useActiveLabelSize(
  active: number,
  { natural = false, key }: { natural?: boolean; key?: string } = {},
) {
  const refs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const seen = React.useRef<Seen>(undefined);

  const follow = React.useCallback(
    (label: HTMLElement, resized: boolean) => {
      const swap = label.parentElement;
      if (!swap) return;
      const text = key ?? label.textContent ?? '';
      const last = seen.current;
      const replaced = last !== undefined && (last.active !== active || last.text !== text);
      // A render that replaces nothing reads no layout.
      if (last && !replaced && !resized) return;
      const size = labelSize(label, natural);
      // While the swap eases, a cut label's box changes on every frame, and its
      // text does not.
      if (last && !replaced && sameSize(last.size, size)) return;
      seen.current = { active, text, size };
      if (last && (replaced || isEasing(swap))) easeSize(swap, last.size, size);
    },
    [active, natural, key],
  );

  // On every render: a label may get a new text with no new `active` or `key`.
  React.useLayoutEffect(() => {
    const label = refs.current[active];
    if (label) follow(label, false);
  });

  // Keeps the size to ease from current, and sees a text that changes inside
  // the label without a render of the swap. It runs before the frame paints.
  React.useLayoutEffect(() => {
    const label = refs.current[active];
    if (!label || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => follow(label, true));
    observer.observe(label);
    return () => observer.disconnect();
  }, [active, follow]);

  return { refs };
}

/** Set on the swap while it eases. */
const EASING = 'data-resizing';

function isEasing(swap: HTMLElement) {
  return swap.hasAttribute(EASING);
}

/** Eases the swap from one size to another, or from where a running ease is. */
function easeSize(swap: HTMLElement, from: Size, to: Size) {
  if (!isEasing(swap)) {
    if (sameSize(from, to)) return;
    swap.setAttribute(EASING, '');
    setSize(swap, from);
    // The transition starts from a size the browser has computed.
    void swap.offsetWidth;
  }
  setSize(swap, to);
  void Promise.allSettled(sizeTransitions(swap).map((transition) => transition.finished)).then(
    () => {
      // A newer ease that took over clears the size itself.
      if (sizeTransitions(swap).length === 0) clearSize(swap);
    },
  );
  // No transition ran (reduced motion): the new size applies now.
  if (sizeTransitions(swap).length === 0) clearSize(swap);
}

/** Sizes less than a tenth of a pixel apart differ only by rounding. */
function sameSize(a: Size, b: Size) {
  return Math.abs(a.width - b.width) < 0.1 && Math.abs(a.height - b.height) < 0.1;
}

function setSize(swap: HTMLElement, { width, height }: Size) {
  swap.style.width = `${width}px`;
  swap.style.height = `${height}px`;
}

function clearSize(swap: HTMLElement) {
  swap.style.width = '';
  swap.style.height = '';
  swap.removeAttribute(EASING);
}

function sizeTransitions(swap: HTMLElement) {
  // Test DOMs have no `getAnimations`.
  return (swap.getAnimations?.() ?? []).filter(
    (animation) =>
      'transitionProperty' in animation &&
      (animation.transitionProperty === 'width' || animation.transitionProperty === 'height'),
  );
}

/**
 * The label's size in layout pixels, with their fraction. Computed sizes
 * ignore a scale on an ancestor (a tooltip's entrance, a pressed card), which
 * `getBoundingClientRect` includes.
 */
function labelSize(label: HTMLElement, natural: boolean): Size {
  const style = getComputedStyle(label);
  const width = Number.parseFloat(style.width) || 0;
  const height = Number.parseFloat(style.height) || 0;
  if (!natural) return { width, height };
  // The whole text, also while it is cut, with the ancestor's scale taken out.
  const range = document.createRange();
  range.selectNodeContents(label);
  const box = label.getBoundingClientRect().width;
  const scale = width > 0 && box > 0 ? box / width : 1;
  return { width: range.getBoundingClientRect().width / scale, height };
}
