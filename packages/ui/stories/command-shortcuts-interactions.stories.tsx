import { HotkeysProvider, useHotkey } from '@tanstack/react-hotkeys';
import type { Meta, StoryObj } from '@storybook/react';
import {
  createContext,
  type ReactNode,
  StrictMode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../src/components/atoms/button.tsx';
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '../src/components/atoms/combobox.tsx';
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandItem,
  CommandItemLabel,
  CommandList,
  CommandShortcut,
} from '../src/components/atoms/command.tsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../src/components/atoms/dialog.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../src/components/atoms/dropdown-menu.tsx';
import { Input } from '../src/components/atoms/input.tsx';
import { Kbd } from '../src/components/atoms/kbd.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../src/components/atoms/popover.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../src/components/atoms/select.tsx';
import { SearchTrigger } from '../src/components/molecules/search-trigger.tsx';
import { hasPageKeyboard, isPaletteBlocked } from '../src/lib/shortcut-layers.ts';

// How an app connects its own command registry and TanStack Hotkeys to
// CommandDialog and `lib/shortcut-layers`. The registry in this file is an
// example: the package has none, because routes, permissions and settings
// belong to the app. The rules are in docs/commands.md.

const meta = {
  title: 'Patterns/Commands and Shortcuts',
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface ExampleCommand {
  id: string;
  label: string;
  hotkey: '/' | 'E';
  run: () => void;
}

const CommandsContext = createContext<{
  commands: readonly ExampleCommand[];
  register: (command: ExampleCommand) => () => void;
}>({ commands: [], register: () => () => {} });

/** With two owners of one key, neither shortcut works. */
const ownsKey = (command: Pick<ExampleCommand, 'hotkey'>, commands: readonly ExampleCommand[]) =>
  commands.filter((other) => other.hotkey === command.hotkey).length === 1;

/** The palette row, the key hint and the shortcut exist while the caller is mounted. */
function useCommand({ id, label, hotkey, run }: ExampleCommand) {
  const { commands, register } = useContext(CommandsContext);
  const latestRun = useRef(run);
  useEffect(() => {
    latestRun.current = run;
  });
  useEffect(
    () => register({ id, label, hotkey, run: () => latestRun.current() }),
    [register, id, label, hotkey],
  );
  useHotkey(hotkey, run, {
    // The default runs both commands. `ownsKey` runs neither.
    conflictBehavior: 'allow',
    enabled: () => ownsKey({ hotkey }, commands) && hasPageKeyboard(),
    ignoreDefaultPrevented: true,
  });
}

function CommandsProvider({ children }: { children: ReactNode }) {
  const [commands, setCommands] = useState<readonly ExampleCommand[]>([]);
  const register = useCallback((command: ExampleCommand) => {
    setCommands((current) => [...current, command]);
    // Removes only this registration, also when a new owner has the same ID.
    return () => setCommands((current) => current.filter((other) => other !== command));
  }, []);
  const value = useMemo(() => ({ commands, register }), [commands, register]);
  return <CommandsContext.Provider value={value}>{children}</CommandsContext.Provider>;
}

function Palette() {
  const { commands } = useContext(CommandsContext);
  const [open, setOpen] = useState(false);
  useHotkey(
    'Mod+K',
    () => {
      // Not in `enabled`: a disabled shortcut leaves the key to the browser.
      if (!isPaletteBlocked()) setOpen(!open);
    },
    { requireReset: true },
  );
  return (
    <>
      {/* Touch has no Mod+K. */}
      <SearchTrigger label="Search commands" collapse="never" onClick={() => setOpen(true)} />
      <CommandDialog open={open} onOpenChange={setOpen}>
        <Command label="Search commands">
          <CommandInput autoFocus placeholder="Search commands..." />
          <CommandList>
            {commands.map((command) => (
              <CommandItem
                key={command.id}
                onSelect={() => {
                  setOpen(false);
                  // After the close, so the focus is back on the page first.
                  queueMicrotask(command.run);
                }}
              >
                <CommandItemLabel>{command.label}</CommandItemLabel>
                {ownsKey(command, commands) && (
                  <CommandShortcut>
                    <Kbd>{command.hotkey}</Kbd>
                  </CommandShortcut>
                )}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

function SearchField({ id, label }: { id: string; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  useCommand({ id, label, hotkey: '/', run: () => input.current?.focus() });
  return <Input ref={input} aria-label={label} placeholder={label} className="w-56" />;
}

const statuses = ['Open', 'Shipped'];

function OrdersPage() {
  const [showOrders, setShowOrders] = useState(true);
  const [showCustomers, setShowCustomers] = useState(false);
  const [editing, setEditing] = useState(false);
  useCommand({ id: 'order.edit-note', label: 'Edit note', hotkey: 'E', run: () => setEditing(true) });
  return (
    <main className="flex flex-col items-start gap-4 p-6">
      <h1 className="text-xl font-semibold">Orders</h1>
      <p className="text-muted-foreground text-sm">
        <Kbd>/</Kbd> moves the focus to the search. <Kbd>E</Kbd> opens the note. Mod+K opens the
        palette.
      </p>
      <Palette />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setShowOrders(!showOrders)}>
          {showOrders ? 'Remove order search' : 'Add order search'}
        </Button>
        <Button variant="outline" onClick={() => setShowCustomers(!showCustomers)}>
          {showCustomers ? 'Remove customer search' : 'Add customer search'}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {showOrders && <SearchField id="orders.search" label="Search orders" />}
        {showCustomers && <SearchField id="customers.search" label="Search customers" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Select defaultValue="Open">
          <SelectTrigger aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Combobox items={statuses}>
          <ComboboxTrigger aria-label="Assign status" render={<Button variant="outline" />}>
            Assign status
          </ComboboxTrigger>
          <ComboboxContent aria-label="Assign status">
            <ComboboxInput aria-label="Find a status" showTrigger={false} />
            <ComboboxList>
              {(status: string) => (
                <ComboboxItem key={status} value={status}>
                  {status}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Details</PopoverTrigger>
          <PopoverContent aria-label="Details">
            <Button variant="outline">Copy details</Button>
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>Actions</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Print</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit note</DialogTitle>
            <DialogDescription>The team can read this note.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </main>
  );
}

const render = () => (
  <StrictMode>
    <HotkeysProvider>
      <CommandsProvider>
        <OrdersPage />
      </CommandsProvider>
    </HotkeysProvider>
  </StrictMode>
);

const page = within(document.body);
const button = (name: string) => page.getByRole('button', { name });
const field = (name: string) => page.getByRole('textbox', { name });
const palette = () => page.queryByRole('dialog', { name: 'Command Palette' });
const pressModK = () =>
  userEvent.keyboard(
    /Mac|iP/.test(navigator.platform) ? '{Meta>}k{/Meta}' : '{Control>}k{/Control}',
  );
const openPalette = async () => {
  await pressModK();
  await waitFor(() => expect(page.getByRole('combobox', { name: 'Search commands' })).toHaveFocus());
};
/** Waits until the focus is in the layer, and returns the element that has it. */
const focusIn = async (layer: HTMLElement) => {
  await waitFor(() => expect(layer).toContainElement(document.activeElement as HTMLElement));
  return document.activeElement;
};
const closeWithEscape = async (role: string) => {
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(page.queryByRole(role)).toBeNull());
};

/** Two commands on one page own `/`. Neither shortcut works until one owner leaves. */
export const Conflict: Story = {
  render,
  play: async ({ step }) => {
    await step('one owner has the key', async () => {
      button('Add customer search').focus();
      await userEvent.keyboard('/');
      await expect(field('Search orders')).toHaveFocus();
      await expect(field('Search orders')).toHaveValue('');
    });
    await step('two owners have no key and keep their rows', async () => {
      await userEvent.click(button('Add customer search'));
      await userEvent.keyboard('/');
      await expect(button('Remove customer search')).toHaveFocus();
      await openPalette();
      for (const name of ['Search orders', 'Search customers']) {
        await expect(page.getByRole('option', { name })).toBeVisible();
      }
      await expect(page.getByRole('option', { name: /^Edit note ?E$/ })).toBeVisible();
      await closeWithEscape('dialog');
    });
    await step('the remaining owner gets the key back', async () => {
      await userEvent.click(button('Remove customer search'));
      await userEvent.keyboard('/');
      await expect(field('Search orders')).toHaveFocus();
    });
  },
};

/** The shortcut and the palette row leave with their owner. */
export const OwnerUnmounts: Story = {
  render,
  play: async () => {
    await userEvent.click(button('Remove order search'));
    await userEvent.keyboard('/');
    await expect(button('Add order search')).toHaveFocus();
    await openPalette();
    await expect(page.queryByRole('option', { name: /Search orders/ })).toBeNull();
    await closeWithEscape('dialog');
    await userEvent.click(button('Add order search'));
    await openPalette();
    await expect(page.getAllByRole('option', { name: /^Search orders ?\/$/ })).toHaveLength(1);
  },
};

/** An open layer has the keys. Only a modal one also blocks Mod+K. */
export const OpenLayers: Story = {
  render,
  play: async ({ step }) => {
    await step('a dialog blocks page shortcuts and Mod+K', async () => {
      button('Details').focus();
      await userEvent.keyboard('e');
      const focused = await focusIn(await page.findByRole('dialog', { name: 'Edit note' }));
      await userEvent.keyboard('/');
      await pressModK();
      await expect(focused).toHaveFocus();
      await expect(palette()).toBeNull();
      await closeWithEscape('dialog');
      await waitFor(() => expect(button('Details')).toHaveFocus());
    });
    for (const [name, role] of [
      ['Actions', 'menu'],
      ['Status', 'listbox'],
    ] as const) {
      await step(`a ${role} blocks page shortcuts`, async () => {
        const trigger = page.getByRole(role === 'menu' ? 'button' : 'combobox', { name });
        await userEvent.click(trigger);
        const popup = await page.findByRole(role);
        const focused = await focusIn(popup);
        await userEvent.keyboard('/');
        await expect(focused).toHaveFocus();
        await closeWithEscape(role);
      });
    }
    for (const [name, role] of [
      ['Details', 'button'],
      ['Assign status', 'combobox'],
    ] as const) {
      await step(`the popup "${name}" blocks page shortcuts, not Mod+K`, async () => {
        await userEvent.click(page.getByRole(role, { name }));
        await focusIn(await page.findByRole('dialog', { name }));
        await expect(hasPageKeyboard()).toBe(false);
        await expect(isPaletteBlocked()).toBe(false);
        await openPalette();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(palette()).toBeNull());
        if (page.queryByRole('dialog')) await closeWithEscape('dialog');
      });
    }
  },
};

/** The palette returns the focus, also when its input has `autoFocus`. */
export const PaletteFocus: Story = {
  render,
  play: async ({ step }) => {
    await step('Escape returns the focus and keeps the text', async () => {
      await userEvent.type(field('Search orders'), 'A-100');
      await openPalette();
      await closeWithEscape('dialog');
      await waitFor(() => expect(field('Search orders')).toHaveFocus());
      await expect(field('Search orders')).toHaveValue('A-100');
    });
    await step('a command that moves the focus keeps it', async () => {
      button('Actions').focus();
      await openPalette();
      await userEvent.click(page.getByRole('option', { name: /Search orders/ }));
      await waitFor(() => expect(palette()).toBeNull());
      await expect(field('Search orders')).toHaveFocus();
    });
    await step('a dialog from a command returns the focus to the page', async () => {
      button('Actions').focus();
      await openPalette();
      await userEvent.click(page.getByRole('option', { name: /Edit note/ }));
      await focusIn(await page.findByRole('dialog', { name: 'Edit note' }));
      await closeWithEscape('dialog');
      await waitFor(() => expect(button('Actions')).toHaveFocus());
    });
    await step('the heading takes the focus of a removed element', async () => {
      field('Search orders').focus();
      await openPalette();
      fireEvent.click(page.getByRole('button', { name: 'Remove order search', hidden: true }));
      await closeWithEscape('dialog');
      await waitFor(() => expect(page.getByRole('heading', { name: 'Orders' })).toHaveFocus());
    });
  },
};

/** Touch has no shortcut and no hover, so each action has a control that fits a phone. */
export const Touch: Story = {
  render: () => (
    <div data-testid="phone" className="w-[390px]">
      {render()}
    </div>
  ),
  play: async ({ step }) => {
    const tap = (target: Element) => userEvent.pointer({ keys: '[TouchA]', target });
    const trigger = button('Search commands (command palette)');
    await step('the page does not scroll sideways', async () => {
      await tap(button('Add customer search'));
      const phone = page.getByTestId('phone');
      await expect(phone.scrollWidth).toBeLessThanOrEqual(phone.clientWidth);
    });
    await step('the menu opens and closes', async () => {
      await tap(button('Actions'));
      await tap(await page.findByRole('menuitem', { name: 'Print' }));
      await waitFor(() => expect(page.queryByRole('menu')).toBeNull());
    });
    await step('the palette runs a command and the focus returns to its control', async () => {
      await tap(trigger);
      await tap(await page.findByRole('option', { name: /Edit note/ }));
      const note = await page.findByRole('dialog', { name: 'Edit note' });
      await tap(within(note).getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
  },
};
