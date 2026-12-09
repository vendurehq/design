import { statusChipRing } from './tint-recipes.ts';

/**
 * The box a chip in a chips field shares with the "+N" chip: the fill, the
 * outline, the height and the corner. `data-armed` marks the chip the next
 * Backspace removes, with the focus ring and no change in size.
 */
export const chipShape = `bg-accent [--status-tone:var(--neutral-text)] ${statusChipRing} h-6 shrink-0 rounded-[calc(var(--radius-xl)-5px)] text-xs font-medium whitespace-nowrap outline-none data-armed:outline-solid data-armed:outline-2 data-armed:-outline-offset-2 data-armed:outline-ring focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring`;

/** The inside of a chip with a remove button: label 8px in, a 16px button 4px from the end. */
export const chipBox = 'flex items-center gap-1.5 ps-2 pe-1';

/** The inside of the "+N" chip. */
export const chipCountBox = 'flex items-center px-1.5 tabular-nums';

/** The gap between chips, `gap-1.5`. */
export const CHIP_GAP = 6;

/**
 * Room kept after the chips for the caret and a typed search. The same at
 * rest, on focus and while typing, so the number of chips does not change
 * on focus or while typing: only a pick, a remove or a resize changes it.
 */
export const INPUT_RESERVE = 40;

/** The narrowest a lone chip shrinks to before its label is cut. */
export const MIN_CHIP_WIDTH = 48;

export type ChipFit = {
  /** How many chips show, from the start. The rest go behind "+N". */
  count: number;
  /** Set when not even the first chip fits: its maximum width, in pixels. */
  firstMax?: number;
};

/**
 * How many chips fit on one line of `available` pixels, leaving room for a
 * "+N" chip of `countWidth` pixels when some do not. At least one chip
 * always shows: when the first does not fit, it shows shortened to
 * `firstMax`, so the field never shows only a count.
 */
export function fitChips(
  widths: readonly number[],
  available: number,
  countWidth: number,
  gap = CHIP_GAP,
): ChipFit {
  let used = 0;
  let count = 0;
  for (let index = 0; index < widths.length; index++) {
    const width = (widths[index] ?? 0) + (index > 0 ? gap : 0);
    const rest = index < widths.length - 1 ? countWidth + gap : 0;
    if (used + width + rest > available) break;
    used += width;
    count++;
  }
  if (count === 0 && widths.length > 0) {
    const rest = widths.length > 1 ? countWidth + gap : 0;
    return { count: 1, firstMax: Math.max(MIN_CHIP_WIDTH, available - rest) };
  }
  return { count };
}
