/**
 * The keyboard rules of MultiSelect's search input, as a function of the
 * field's state and the key. MultiSelect applies the action; Base UI keeps
 * every key this returns `pass` or `disarm` for.
 */
export type MultiSelectKeyState = {
  key: string;
  /** The search input holds no text. */
  inputEmpty: boolean;
  /** The list is open. */
  open: boolean;
  /**
   * The search is empty and the user has not moved the highlight with an
   * arrow key or the pointer: Base UI may hold a highlighted row, but the
   * row does not show as highlighted.
   */
  quiet: boolean;
  /** Base UI holds a highlighted row. */
  hasHighlight: boolean;
  /**
   * The search changed and its results have not arrived: the rows on screen
   * belong to the previous search.
   */
  stale: boolean;
  /** How many values are picked. */
  valueCount: number;
  /** The index of the value the next Backspace removes, if one is marked. */
  armed: number | null;
};

export type MultiSelectKeyAction =
  /** Show the row Base UI holds instead of moving past it. Base UI does nothing. */
  | { type: 'reveal' }
  /** Nothing happens. Base UI does nothing. */
  | { type: 'block' }
  /** Mark the value at `index`; the next Backspace removes it. Base UI does nothing. */
  | { type: 'arm'; index: number }
  /** Remove the value at `index`. Base UI does nothing. */
  | { type: 'remove'; index: number }
  /** Drop the mark and keep the values. Base UI does nothing. */
  | { type: 'escape' }
  /** Drop the mark; Base UI handles the key. */
  | { type: 'disarm' }
  /** Base UI handles the key. */
  | { type: 'pass' };

export function multiSelectKeyAction(state: MultiSelectKeyState): MultiSelectKeyAction {
  const { key, inputEmpty, open, quiet, hasHighlight, stale, valueCount, armed } = state;

  // After an open or a pick, Base UI holds a row without showing it. The
  // first arrow shows that row, so ArrowDown lands on the first result.
  if ((key === 'ArrowDown' || key === 'ArrowUp') && open && quiet && hasHighlight) {
    return { type: 'reveal' };
  }

  // Enter picks only a row the user can see highlighted, from the current
  // search: not a hidden highlight, not an empty list (Base UI would close
  // it), and not a row of the previous search while the new one loads.
  if (key === 'Enter' && open && (quiet || !hasHighlight || stale)) {
    return { type: 'block' };
  }

  // Backspace in an empty search takes two presses: the first marks the last
  // value, the second removes it. Base UI would remove the last chip on
  // screen in one press, which is not the last value once some are behind
  // "+N".
  if (key === 'Backspace' && inputEmpty && valueCount > 0) {
    const last = valueCount - 1;
    return armed === last ? { type: 'remove', index: last } : { type: 'arm', index: last };
  }

  // Base UI clears every value on Escape while the list is closed.
  if (key === 'Escape' && !open) return { type: 'escape' };

  if (armed !== null && key !== 'Shift') return { type: 'disarm' };
  return { type: 'pass' };
}
