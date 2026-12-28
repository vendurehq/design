import type { Meta, StoryObj } from '@storybook/react';
import { LogOutIcon, SettingsIcon } from 'lucide-react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../src/components/atoms/alert-dialog.tsx';
import { Button } from '../src/components/atoms/button.tsx';
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from '../src/components/atoms/combobox.tsx';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '../src/components/atoms/context-menu.tsx';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../src/components/atoms/dialog.tsx';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../src/components/atoms/dropdown-menu.tsx';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '../src/components/atoms/hover-card.tsx';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '../src/components/atoms/navigation-menu.tsx';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '../src/components/atoms/popover.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../src/components/atoms/select.tsx';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '../src/components/atoms/sheet.tsx';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../src/components/atoms/tooltip.tsx';

// Mounted tests for the v3 overlays. Each story opens its overlay in a real
// browser (CI step "Storybook a11y smoke test"). The look stories read computed
// styles, so a change to the radius, the shadow, the item size or the motion
// fails here. The closing stories hit test the page while an overlay leaves.
// Overlays render in a portal on `body`, so queries run against `document.body`.

const meta = {
  title: 'Atoms/Overlays/Interactions',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const body = () => within(document.body);

/** The element that carries the given data-slot, once it is in the document. */
async function findSlot(slot: string): Promise<HTMLElement> {
  let element: HTMLElement | null = null;
  await waitFor(() => {
    element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    expect(element).not.toBeNull();
  });
  return element as unknown as HTMLElement;
}

/**
 * The shared overlay surface: the overlay shadow, no ring, and the entrance
 * transition. Base UI holds transitions off while it positions a menu or a
 * select, so the transition checks wait for the popup to settle.
 */
async function expectOverlaySurface(element: HTMLElement, radius: string) {
  const style = getComputedStyle(element);
  await expect(style.borderTopLeftRadius).toBe(radius);
  await expect(style.boxShadow).not.toBe('none');
  await waitFor(() => {
    expect(style.transitionProperty).toContain('opacity');
    expect(style.transitionProperty).toContain('scale');
    // The strong ease-out token.
    expect(style.transitionTimingFunction).toContain('cubic-bezier(0.19, 1, 0.22, 1)');
  });
}

export const TooltipLook: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip defaultOpen>
        <TooltipTrigger render={<Button variant="outline" />}>Copy</TooltipTrigger>
        <TooltipContent>Copy the order code</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
  play: async () => {
    const tooltip = await findSlot('tooltip-content');
    const style = getComputedStyle(tooltip);
    await expect(style.borderTopLeftRadius).toBe('6px');
    await expect(style.fontSize).toBe('12px');
    await expect(style.fontWeight).toBe('500');
    // The v3 look metrics: 7px by 10px padding, 17px lines.
    await expect(style.paddingTop).toBe('7px');
    await expect(style.paddingBottom).toBe('7px');
    await expect(style.paddingLeft).toBe('10px');
    await expect(style.lineHeight).toBe('17px');
    // Opens in 125ms: the fade on the CSS `ease` curve (ease-soft), the scale on the strong ease-out.
    await expect(style.transitionDuration).toBe('0.125s');
    await expect(style.transitionTimingFunction).toMatch(
      /^(ease|cubic-bezier\(0\.25, 0\.1, 0\.25, 1\)), cubic-bezier\(0\.19, 1, 0\.22, 1\)$/,
    );
    // No arrow element inside the popup.
    await expect(tooltip.children.length).toBe(0);
  },
};

/**
 * The menu motion every popup shares: opacity in 160ms, scale and translate in
 * 200ms, from 2px away from the trigger. Waits for Base UI to turn the
 * transition on after positioning.
 */
async function expectPopupMotion(element: HTMLElement) {
  const style = getComputedStyle(element);
  await waitFor(() => {
    // The NavigationMenu popup also resizes, so it lists width and height after these.
    expect(style.transitionProperty).toMatch(/^opacity, scale, translate(,|$)/);
    expect(style.transitionDuration).toMatch(/^0\.16s, 0\.2s, 0\.2s(,|$)/);
  });
}

export const PopoverLook: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Dimensions</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the size of the label.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Dimensions' }));
    const popover = await findSlot('popover-content');
    await expectOverlaySurface(popover, '12px');
    await expectPopupMotion(popover);
  },
};

export const DropdownMenuLook: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>Actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>
          <SettingsIcon />
          Settings
        </DropdownMenuItem>
        <DropdownMenuCheckboxItem checked>Show archived</DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <LogOutIcon />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }));
    const menu = await findSlot('dropdown-menu-content');
    await expectOverlaySurface(menu, '12px');
    await expectPopupMotion(menu);
    await expect(getComputedStyle(menu).paddingTop).toBe('5px');
    // offsetWidth ignores the entrance scale. Short items still get a 240px menu.
    await expect(menu.offsetWidth).toBeGreaterThanOrEqual(240);

    const item = body().getByRole('menuitem', { name: 'Settings' });
    const itemStyle = getComputedStyle(item);
    // offsetHeight ignores the entrance scale.
    await expect(item.offsetHeight).toBe(34);
    // The popup's 12px minus its 5px padding.
    await expect(itemStyle.borderTopLeftRadius).toBe('7px');
    await expect(itemStyle.fontSize).toBe('14px');
    const icon = item.querySelector('svg') as SVGElement;
    await expect(getComputedStyle(icon).strokeWidth).toBe('1.75px');
    await expect(getComputedStyle(icon).width).toBe('15px');
    await expect(itemStyle.columnGap).toBe('10px');

    // The destructive item reads in the destructive-text slot.
    const destructive = body().getByRole('menuitem', { name: 'Log out' });
    const probe = document.createElement('span');
    probe.className = 'text-destructive-text';
    destructive.append(probe);
    await expect(getComputedStyle(destructive).color).toBe(getComputedStyle(probe).color);
    // It hovers with a 10% destructive tint, in light and dark.
    probe.className = 'bg-destructive/10';
    await userEvent.hover(destructive);
    await waitFor(() => expect(getComputedStyle(destructive).backgroundColor).toBe(getComputedStyle(probe).backgroundColor));
    probe.remove();
  },
};

export const SelectLook: Story = {
  render: () => (
    <Select
      defaultValue="eur"
      items={[
        { value: 'eur', label: 'Euro' },
        { value: 'usd', label: 'US dollar' },
      ]}
    >
      <SelectTrigger aria-label="Currency">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectItem value="eur">Euro</SelectItem>
        <SelectItem value="usd">US dollar</SelectItem>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Currency' }));
    const popup = await findSlot('select-content');
    await expectOverlaySurface(popup, '12px');
    await expectPopupMotion(popup);
    const option = await body().findByRole('option', { name: 'US dollar' });
    await expect(option.offsetHeight).toBe(34);
  },
};

/**
 * A Select with a value opens over its trigger when there is room. Near the
 * edge of the viewport Base UI places the list below the trigger instead, and
 * then it fades in like the other popups.
 */
export const SelectFallbackLook: Story = {
  render: () => (
    <Select
      defaultValue="usd"
      items={[
        { value: 'eur', label: 'Euro' },
        { value: 'usd', label: 'US dollar' },
      ]}
    >
      <SelectTrigger aria-label="Currency">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="eur">Euro</SelectItem>
        <SelectItem value="usd">US dollar</SelectItem>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Currency' }));
    const popup = await findSlot('select-content');
    await waitFor(() => expect(popup.dataset.side).toBe('bottom'));
    await expectPopupMotion(popup);
  },
};

const textCentre = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  const box = range.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

/**
 * Samples every frame while the list is shown: how far the selected label in
 * the list is from the label in the trigger, and how many frames the popup is
 * between hidden and fully shown.
 */
function trackSelectedLabel(trigger: HTMLElement) {
  const value = trigger.querySelector('[data-slot=select-value]') as HTMLElement;
  let running = true;
  let offset = 0;
  let frames = 0;
  let fading = 0;
  let growing = 0;
  let uncovered = 0;
  let shadowOffset = 0;
  let shadowFrames = 0;
  const tick = () => {
    const popup = document.querySelector('[data-slot=select-content]') as HTMLElement | null;
    const label = popup?.querySelector('[data-selected]')?.firstElementChild;
    if (popup && label && !popup.parentElement?.hidden) {
      const from = textCentre(label);
      const to = textCentre(value);
      offset = Math.max(offset, Math.hypot(from.x - to.x, from.y - to.y));
      frames += 1;
      const style = getComputedStyle(popup);
      const opacity = Number(style.opacity);
      if (opacity > 0 && opacity < 1) fading += 1;
      // The visible box is the popup box less the clip-path insets.
      const sides = (style.clipPath.match(/inset\(([^)]*?)(?: round|\))/)?.[1] ?? '0').split(' ').map(parseFloat);
      const [top = 0] = sides;
      const right = sides[1] ?? top;
      const bottom = sides[2] ?? top;
      const left = sides[3] ?? right;
      if ([top, right, bottom, left].some((inset) => inset > 0.5)) growing += 1;
      const box = popup.getBoundingClientRect();
      const visible = { top: box.top + top, right: box.right - right, bottom: box.bottom - bottom, left: box.left + left };
      const cap = popup.parentElement?.querySelector('[data-slice="top"]');
      const base = popup.parentElement?.querySelector('[data-slice="bottom"]');
      if (cap && base && popup.hasAttribute('data-select-placed')) {
        const upper = cap.getBoundingClientRect();
        const lower = base.getBoundingClientRect();
        shadowOffset = Math.max(shadowOffset,
          Math.abs(upper.top - visible.top), Math.abs(lower.bottom - visible.bottom),
          Math.abs(upper.left - visible.left), Math.abs(upper.right - visible.right));
        shadowFrames++;
      }
      const target = trigger.getBoundingClientRect();
      uncovered = Math.max(
        uncovered,
        visible.top - target.top,
        target.right - visible.right,
        target.bottom - visible.bottom,
        visible.left - target.left
      );
    }
    if (running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    stop() {
      running = false;
      return { offset, frames, fading, growing, uncovered, shadowFrames, shadowOffset };
    },
  };
}

/**
 * With room around the trigger, the list sits over it, covers it and grows out
 * of it: from the first frame to the last it covers the trigger, it does not
 * fade, its clip-path grows from the trigger's box and shrinks back into it,
 * and the selected label stays on the label in the trigger.
 */
export const SelectAlignedLook: Story = {
  render: () => (
    <div className="pt-60">
      <Select
        defaultValue="usd"
        items={[
          { value: 'eur', label: 'Euro' },
          { value: 'usd', label: 'US dollar' },
        ]}
      >
        <SelectTrigger aria-label="Currency">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="eur">Euro</SelectItem>
          <SelectItem value="usd">US dollar</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', { name: 'Currency' });
    const track = trackSelectedLabel(trigger);
    await userEvent.click(trigger);
    const popup = await findSlot('select-content');
    await waitFor(() => expect(popup.dataset.side).toBe('none'));
    await waitFor(() => {
      const style = getComputedStyle(popup);
      expect(style.transitionProperty).toBe('opacity, clip-path');
      expect(style.transitionDuration).toBe('0.24s');
    });
    await waitFor(() => expect(popup.hasAttribute('data-starting-style')).toBe(false));
    await Promise.all(popup.getAnimations().map((animation) => animation.finished));
    // Keyboard close animates too.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup.parentElement?.hidden || !popup.isConnected).toBe(true));
    const { offset, frames, fading, growing, uncovered, shadowFrames, shadowOffset } = track.stop();
    // The list was on screen for the whole motion, not for one frame.
    await expect(frames).toBeGreaterThan(8);
    await expect(growing).toBeGreaterThan(4);
    await expect(fading).toBe(0);
    await expect(uncovered).toBeLessThan(0.5);
    await expect(shadowFrames).toBeGreaterThan(4);
    await expect(shadowOffset, 'Shadow caps follow the visible panel').toBeLessThan(1);
    // The label never left the trigger label.
    await expect(offset).toBeLessThan(0.5);
  },
};

export const SelectPickOverTrigger: Story = {
  render: SelectAlignedLook.render,
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', { name: 'Currency' });
    // Pick above and below the current value. Inspect the last visible frame
    // before Base UI hides the popup and returns the field to the page.
    for (const name of ['Euro', 'US dollar']) {
      await userEvent.click(trigger);
      const popup = await findSlot('select-content');
      await waitFor(() => expect(popup.dataset.selectPlaced).toBe(''));
      await Promise.all(popup.getAnimations().map((animation) => animation.finished));
      const picked = within(popup).getByRole('option', { name });
      const selected = within(popup).getByRole('option', { selected: true });
      const surface = getComputedStyle(selected, '::before');
      await expect(surface.content).not.toBe('none');
      const fill = surface.backgroundColor;
      await expect(fill).toBe(getComputedStyle(trigger).backgroundColor);
      await userEvent.hover(picked);
      await expect(getComputedStyle(picked, '::before').content).not.toBe('none');
      await expect(getComputedStyle(picked, '::before').backgroundColor).toBe(fill);

      const mark = popup.querySelector<SVGElement>('[data-slot=select-fold-mark]')!;
      const chevron = trigger.querySelector('[data-slot=select-chevron]')!;
      const markOffset = () => {
        const icon = mark.getBoundingClientRect();
        const fieldIcon = chevron.getBoundingClientRect();
        return Math.max(Math.abs(icon.left - fieldIcon.left), Math.abs(icon.top - fieldIcon.top));
      };
      await expect(markOffset(), 'Open checkmark stays on the field icon').toBeLessThan(1);

      const lastFrame = new Promise<[DOMRect, DOMRect, number]>((resolve) => {
        const observer = new MutationObserver(() => {
          if (!popup.hasAttribute('data-picking')) return;
          observer.disconnect();
          const animations = popup.getAnimations({ subtree: true });
          let maxOffset = 0;
          for (const fraction of [0, 0.25, 0.5, 0.75, 0.999]) {
            for (const animation of animations) {
              const duration = Number(animation.effect?.getTiming().duration);
              if (duration > 0) animation.currentTime = duration * fraction;
            }
            maxOffset = Math.max(maxOffset, markOffset());
          }
          resolve([picked.getBoundingClientRect(), picked.firstElementChild!.getBoundingClientRect(), maxOffset]);
        });
        observer.observe(popup, { attributes: true, attributeFilter: ['data-picking'] });
      });
      await userEvent.click(picked);
      const [row, label, maxOffset] = await lastFrame;
      const field = trigger.getBoundingClientRect();
      await expect(Math.abs(row.top + row.height / 2 - (field.top + field.height / 2)), 'row centre at handoff').toBeLessThan(1);
      await expect(Math.abs(label.top + label.height / 2 - (row.top + row.height / 2)), 'label centre at handoff').toBeLessThan(1);
      await expect(maxOffset, 'The icon stays on the chevron throughout the pick').toBeLessThan(1);
      await waitFor(() => expect(popup.parentElement?.hidden || !popup.isConnected).toBe(true));
      await expect(trigger).toHaveTextContent(name);
    }
  },
};

export const ComboboxLook: Story = {
  render: () => (
    <Combobox items={['Austria', 'France', 'Germany']}>
      <ComboboxTrigger aria-label="Country" className="w-64">
        <ComboboxValue placeholder="Select a country" />
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput aria-label="Search countries" placeholder="Search" showTrigger={false} />
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Country' }));
    const popup = await findSlot('combobox-content');
    await expectOverlaySurface(popup, '12px');
    await expectPopupMotion(popup);
    // The overlay shadow alone, with no ring on top.
    const probe = document.createElement('div');
    probe.className = 'shadow-overlay';
    popup.parentElement?.append(probe);
    await expect(getComputedStyle(popup).boxShadow).toBe(getComputedStyle(probe).boxShadow);
    probe.remove();
    // Items are 34px, as in Select and DropdownMenu.
    const option = await body().findByRole('option', { name: 'France' });
    await expect(option.offsetHeight).toBe(34);
  },
};

export const HoverCardLook: Story = {
  render: () => (
    // Open from the start: a hover waits out the open delay.
    <HoverCard defaultOpen>
      <HoverCardTrigger render={<Button variant="link" />}>Acme Inc.</HoverCardTrigger>
      <HoverCardContent>Customer since 2021 · 48 orders</HoverCardContent>
    </HoverCard>
  ),
  play: async () => {
    const card = await findSlot('hover-card-content');
    await expectOverlaySurface(card, '12px');
    await expectPopupMotion(card);
  },
};

export const ContextMenuLook: Story = {
  render: () => (
    <ContextMenu>
      <ContextMenuTrigger>
        <div className="flex h-24 w-64 items-center justify-center rounded-lg border border-dashed text-sm">
          Order #1042
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Copy order code</ContextMenuItem>
        <ContextMenuItem>Open customer</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.pointer({ keys: '[MouseRight]', target: within(canvasElement).getByText('Order #1042') });
    const menu = await findSlot('context-menu-content');
    await expectOverlaySurface(menu, '12px');
    await expectPopupMotion(menu);
  },
};

export const NavigationMenuLook: Story = {
  render: () => (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Catalog</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-64 gap-1 p-2">
              <li>
                <NavigationMenuLink href="#">Products</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#">Collections</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Catalog' }));
    const content = await findSlot('navigation-menu-content');
    // The popup that holds the content has no slot of its own: it is the
    // nearest ancestor on the overlay shadow.
    let popup = content.parentElement;
    while (popup && !popup.className.includes('shadow-overlay')) popup = popup.parentElement;
    await expect(popup).not.toBeNull();
    await expectOverlaySurface(popup as HTMLElement, '12px');
    await expectPopupMotion(popup as HTMLElement);
  },
};

export const AlertDialogLook: Story = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>Discard</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard draft?</AlertDialogTitle>
          <AlertDialogDescription>Your unsaved changes will be lost.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Discard' }));
    const dialog = await body().findByRole('alertdialog');
    await expectOverlaySurface(dialog, '12px');
    const style = getComputedStyle(dialog);
    await expect(style.paddingTop).toBe('20px');
    await expect(style.maxWidth).toBe('440px');
    await expect(getComputedStyle(within(dialog).getByRole('heading')).fontSize).toBe('16px');
    // The scrim fades with the dialog.
    const scrim = await findSlot('alert-dialog-overlay');
    await expect(getComputedStyle(scrim).transitionProperty).toContain('opacity');
  },
};

/**
 * What a mouse press at the centre of `target` would hit. `userEvent.click`
 * dispatches to an element and skips this hit test.
 */
function hitAt(target: Element) {
  const box = target.getBoundingClientRect();
  return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
}

/**
 * Presses Escape and runs `check` while `parts` are closing. Base UI unmounts a
 * popup only after its animations finish, and a script animation holds that off.
 */
async function whileClosing(parts: HTMLElement[], check: () => Promise<void>) {
  const holds = parts.map((part) => part.animate([], { duration: 60_000 }));
  try {
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      for (const part of parts) expect(part).toHaveAttribute('data-ending-style');
    });
    await check();
  } finally {
    // Also after a failed check: the runner would report the held animation instead.
    for (const hold of holds) hold.finish();
  }
  await waitFor(() => expect(parts[0]).not.toBeInTheDocument());
}

/**
 * The open overlay blocks the page. A closing one lets a press through, and the
 * closing popup still takes the presses on its own area.
 */
async function expectClicksPassWhileClosing(canvasElement: HTMLElement, slot: string) {
  const canvas = within(canvasElement);
  const pageButton = canvas.getByRole('button', { name: 'Page action' });
  await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
  const popup = await findSlot(`${slot}-content`);
  const overlay = await findSlot(`${slot}-overlay`);
  // During the open animation, and after it.
  await expect(hitAt(pageButton)).toBe(overlay);
  await expect(popup.contains(hitAt(popup))).toBe(true);
  await Promise.all(popup.getAnimations().map((animation) => animation.finished));
  await expect(hitAt(pageButton)).toBe(overlay);
  await expect(popup.contains(hitAt(popup))).toBe(true);

  await whileClosing([popup, overlay], async () => {
    await expect(hitAt(pageButton)).toBe(pageButton);
    await expect(popup.contains(hitAt(popup))).toBe(true);
  });
}

export const DialogClosingPassesClicks: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button variant="outline">Page action</Button>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Rename collection</DialogTitle>
        </DialogContent>
      </Dialog>
    </div>
  ),
  play: ({ canvasElement }) => expectClicksPassWhileClosing(canvasElement, 'dialog'),
};

export const AlertDialogClosingPassesClicks: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button variant="outline">Page action</Button>
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>Open</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard draft?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  ),
  play: ({ canvasElement }) => expectClicksPassWhileClosing(canvasElement, 'alert-dialog'),
};

export const SheetClosingPassesClicks: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button variant="outline">Page action</Button>
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Open</SheetTrigger>
        <SheetContent>
          <SheetTitle>Filters</SheetTitle>
        </SheetContent>
      </Sheet>
    </div>
  ),
  play: ({ canvasElement }) => expectClicksPassWhileClosing(canvasElement, 'sheet'),
};

/**
 * While the inner dialog closes, the outer one is usable outside the inner
 * popup, and the page stays blocked.
 */
export const NestedDialogClosing: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button variant="outline">Page action</Button>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Edit product</DialogTitle>
          {/* Puts the button below the area of the inner popup. */}
          <div className="h-40" />
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>Add variant</DialogTrigger>
            <DialogContent data-inner="">
              <DialogTitle>New variant</DialogTitle>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pageButton = canvas.getByRole('button', { name: 'Page action' });
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    const outer = await findSlot('dialog-content');
    const overlay = await findSlot('dialog-overlay');
    const nestedTrigger = within(outer).getByRole('button', { name: 'Add variant' });
    await userEvent.click(nestedTrigger);
    const inner = await waitFor(() => {
      const element = document.querySelector<HTMLElement>('[data-inner]');
      expect(element).not.toBeNull();
      return element as HTMLElement;
    });
    await Promise.all(inner.getAnimations().map((animation) => animation.finished));
    await expect(hitAt(pageButton)).toBe(overlay);

    await whileClosing([inner], async () => {
      await expect(inner.contains(hitAt(inner))).toBe(true);
      await expect(hitAt(nestedTrigger)).toBe(nestedTrigger);
      await expect(hitAt(pageButton)).toBe(overlay);
    });

    await expect(hitAt(nestedTrigger)).toBe(nestedTrigger);
    await expect(hitAt(pageButton)).toBe(overlay);
    await expect(outer).not.toHaveAttribute('data-ending-style');
  },
};
