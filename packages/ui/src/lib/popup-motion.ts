/**
 * How a popup opens from its trigger, as the v3-look menu does: opacity in
 * `popup-fade` (160ms), scale and translate in `normal` (200ms) on the strong
 * ease-out, from scale 0.96 and 2px towards the trigger. It closes in `quick`
 * (120ms): the scale and the drop on the strong ease-out, so the popup moves
 * at once, and the fade on `ease-soft`, so it stays readable while it goes.
 * Reduced motion keeps the fade and drops the scale and the drop.
 *
 * DropdownMenu, ContextMenu, Select, Combobox, Popover, HoverCard and the
 * NavigationMenu popup share it, so they open alike. Base UI sets
 * `--transform-origin` and `data-side` on each popup.
 *
 * A Select list placed over its trigger has `data-side="none"`: it has no
 * side, so `SelectContent` drops the slide, the scale and the fade, and grows
 * the list out of the trigger's box with its fold timings.
 * Reduced motion keeps the fade.
 */
export const popupMotion = [
  'origin-(--transform-origin) transition-[opacity,scale,translate] [transition-duration:var(--transition-duration-popup-fade),var(--transition-duration-normal),var(--transition-duration-normal)] ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-quick data-ending-style:ease-[var(--ease-soft),var(--ease-out),var(--ease-out)] motion-safe:data-starting-style:scale-96 motion-safe:data-ending-style:scale-96',
  // Read the resolved side after collision handling. Base UI retains
  // logical sides when the caller supplied one.
  'data-[side=top]:[--popup-shift:0_--spacing(0.5)] data-[side=bottom]:[--popup-shift:0_--spacing(-0.5)]',
  'data-[side=left]:[--popup-shift:--spacing(0.5)_0] data-[side=right]:[--popup-shift:--spacing(-0.5)_0]',
  'data-[side=inline-start]:[--popup-shift:--spacing(0.5)_0] rtl:data-[side=inline-start]:[--popup-shift:--spacing(-0.5)_0]',
  'data-[side=inline-end]:[--popup-shift:--spacing(-0.5)_0] rtl:data-[side=inline-end]:[--popup-shift:--spacing(0.5)_0]',
  'motion-safe:data-starting-style:[translate:var(--popup-shift,none)] motion-safe:data-ending-style:[translate:var(--popup-shift,none)]',
].join(' ');
