const DIALOG = '[role="dialog"], [role="alertdialog"], dialog[open]';

/** A layer that closes stays in the document until its exit animation ends. It no longer counts. */
const CLOSED = '[hidden], [data-closed], [data-state="closed"]';

/**
 * Popups with the dialog role that leave the page usable. The components set no
 * `aria-modal`, so they are known by their slot. A Combobox popup has the
 * dialog role when its input is inside it.
 */
const NOT_MODAL =
  '[data-slot="popover-content"], [data-slot="combobox-content"], [aria-modal="false"]';

const PALETTE = '[data-command-palette]';

const openLayers = (selector: string) =>
  [...document.querySelectorAll(selector)].filter((layer) => !layer.matches(CLOSED));

const openModals = () => openLayers(DIALOG).filter((dialog) => !dialog.matches(NOT_MODAL));

/**
 * Whether the keys go to the page, so that a page shortcut may act. It is
 * `false` while a modal dialog, a sheet, the command palette or a menu is open,
 * and while the focus is in a popup, such as a Popover or the list of a Select.
 * Call it when the key is pressed, not during render. It does not look for text
 * fields or text composition: the shortcut library does that.
 */
export function hasPageKeyboard(): boolean {
  return (
    openModals().length === 0 &&
    openLayers('[role="menu"]').length === 0 &&
    !document.activeElement?.closest(`${DIALOG}, [role="listbox"]`)
  );
}

/**
 * Whether a modal dialog other than the command palette is open. The shortcut
 * of the palette does nothing then, because the palette would lead away from
 * the dialog and its draft. The palette itself does not count, so the same
 * shortcut closes it. Call it when the key is pressed, not during render.
 */
export function isPaletteBlocked(): boolean {
  return openModals().some((dialog) => !dialog.matches(PALETTE));
}
