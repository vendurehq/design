import { PackageIcon } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { Button } from '../../src/components/atoms/button.tsx';
import {
  Card,
  CardContent,
  CardHeader,
  CardTable,
  CardTitle,
} from '../../src/components/atoms/card.tsx';
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '../../src/components/atoms/combobox.tsx';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../../src/components/atoms/command.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../src/components/atoms/dialog.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../src/components/atoms/dropdown-menu.tsx';
import { Field, FieldGroup, FieldLabel } from '../../src/components/atoms/field.tsx';
import { Input } from '../../src/components/atoms/input.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../src/components/atoms/select.tsx';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '../../src/components/atoms/sheet.tsx';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '../../src/components/atoms/sidebar.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../src/components/atoms/table.tsx';
import { TabsLink, TabsNav } from '../../src/components/atoms/tabs.tsx';
import { Textarea } from '../../src/components/atoms/textarea.tsx';
import {
  AppShell,
  AppShellContent,
  AppShellHeader,
  AppShellMain,
  AppShellPage,
} from '../../src/components/molecules/app-shell.tsx';
import { CodeBlock } from '../../src/components/molecules/code-block.tsx';
import { type Mode, Scroller, scrollFade } from './scrollbar-options.tsx';

const PRODUCTS = [
  'Stoneware Mug',
  'Linen Apron',
  'Oak Serving Board',
  'Ceramic Pour-Over',
  'Brass Desk Lamp',
  'Wool Throw',
  'Enamel Teapot',
  'Walnut Tray',
  'Glass Carafe',
  'Copper Pan',
  'Cotton Napkins',
  'Terracotta Planter',
];
const ROWS = Array.from({ length: 36 }, (_, index) => ({
  name: `${PRODUCTS[index % PRODUCTS.length]} ${index + 1}`,
  sku: `MC-${1040 + index}`,
}));
const COUNTRIES = [
  'Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland',
  'France', 'Germany', 'Greece', 'Hungary', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg',
  'Malta', 'Netherlands', 'Norway', 'Poland', 'Portugal', 'Romania', 'Slovakia', 'Slovenia', 'Spain',
  'Sweden', 'Switzerland', 'United Kingdom',
];
export const SECTIONS = [
  'Overview', 'Orders', 'Products', 'Collections', 'Customers', 'Promotions', 'Shipping methods',
  'Payment methods', 'Tax rates', 'Channels', 'Webhooks', 'Audit log',
];

const rowClassName = 'border-border flex items-center gap-3 border-t px-4 py-2.5 text-sm first:border-t-0';

function ProductRows({ count = ROWS.length }: { count?: number }) {
  return ROWS.slice(0, count).map((row) => (
    <div key={row.sku} className={rowClassName}>
      <PackageIcon aria-hidden className="text-muted-foreground size-4" />
      <span className="truncate">{row.name}</span>
      <span className="text-muted-foreground ms-auto tabular-nums">{row.sku}</span>
    </div>
  ));
}

function Nav() {
  return ['Catalog', 'Sales', 'Settings'].map((group) => (
    <SidebarGroup key={group}>
      <SidebarGroupLabel>{group}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {SECTIONS.slice(0, 8).map((section) => (
            <SidebarMenuItem key={section}>
              <SidebarMenuButton isActive={group === 'Catalog' && section === 'Products'}>
                {section}
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}

/** The app frame: the sidebar and the page scroll on their own. */
export function ShellDemo({ page, sidebar }: { page: Mode; sidebar: Mode }) {
  const content = (
    <AppShellPage>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-style-section-title">Products</p>
        <Button size="sm" variant="outline">
          Export
        </Button>
      </div>
      <ProductRows />
    </AppShellPage>
  );
  return (
    <AppShell className="h-96 rounded-xl border" data-demo="shell">
      <SidebarProvider className="min-h-0 w-auto">
        <Sidebar collapsible="none" className="border-sidebar-border border-e">
          {sidebar === 'scroll-area' ? (
            <SidebarContent className="overflow-hidden">
              <Scroller mode={sidebar} className="min-h-0 flex-1">
                <Nav />
              </Scroller>
            </SidebarContent>
          ) : (
            <SidebarContent ref={sidebar === 'hidden' ? scrollFade : undefined} className={sidebar === 'hidden' ? 'scroll-fade-y' : undefined}>
              <Nav />
            </SidebarContent>
          )}
        </Sidebar>
      </SidebarProvider>
      <AppShellContent>
        <AppShellHeader>
          <span className="text-sm">Catalog</span>
        </AppShellHeader>
        {page === 'scroll-area' ? (
          <AppShellMain className="flex flex-col overflow-hidden">
            <Scroller mode={page} className="min-h-0 flex-1">
              {content}
            </Scroller>
          </AppShellMain>
        ) : (
          <AppShellMain ref={page === 'hidden' ? scrollFade : undefined} className={page === 'hidden' ? 'scroll-fade-y' : undefined}>
            {content}
          </AppShellMain>
        )}
      </AppShellContent>
    </AppShell>
  );
}

export function TableDemo({ mode }: { mode: Mode }) {
  const columns = ['Order', 'Customer', 'Placed', 'Channel', 'Shipping', 'Payment', 'Country', 'Total'];
  const table = (
    <Table className="min-w-7xl whitespace-nowrap">
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column}>{column}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {['Nordic Supply Co', 'Lumen Studio', 'Atlas Freight', 'Verde Market'].map((name, index) => (
          <TableRow key={name}>
            <TableCell>{`#${10432 - index}`}</TableCell>
            <TableCell>{name}</TableCell>
            <TableCell>{`${index + 2} hours ago`}</TableCell>
            <TableCell>Wholesale Europe</TableCell>
            <TableCell>Express, next working day</TableCell>
            <TableCell>Invoice, 30 days</TableCell>
            <TableCell>{COUNTRIES[index * 3]}</TableCell>
            <TableCell className="tabular-nums">{`€${(1240 - index * 210).toFixed(2)}`}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Orders</CardTitle>
      </CardHeader>
      <CardTable data-demo="table" className={mode === 'scroll-area' ? 'scroll-in-area' : undefined}>
        {mode === 'scroll-area' ? (
          <Scroller mode={mode} axis="x">
            {table}
          </Scroller>
        ) : (
          table
        )}
      </CardTable>
    </Card>
  );
}

export function ListDemo({ mode, count }: { mode: Mode; count?: number }) {
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="border-b">
        <CardTitle>Variants</CardTitle>
      </CardHeader>
      <Scroller mode={mode} label="Variants" className="h-64">
        <ProductRows count={count} />
      </Scroller>
    </Card>
  );
}

const FIELDS = ['Name', 'Company', 'Street', 'City', 'Postal code', 'Region', 'Phone', 'VAT number', 'Reference', 'Cost centre', 'Contact', 'Note'];

function AddressFields({ id }: { id: string }) {
  return (
    <FieldGroup>
      {FIELDS.map((field) => (
        <Field key={field}>
          <FieldLabel htmlFor={`${id}-${field}`}>{field}</FieldLabel>
          <Input id={`${id}-${field}`} />
        </Field>
      ))}
    </FieldGroup>
  );
}

export function DialogDemo({ mode }: { mode: Mode }) {
  const native = mode === 'native';
  return (
    <div className="flex flex-wrap gap-2">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
        {/* The popup draws the surface and scrolls. A fade or a ScrollArea needs
            the body to scroll instead, or the fade would eat the surface. */}
        <DialogContent className={native ? undefined : 'flex flex-col overflow-hidden'}>
          <DialogHeader>
            <DialogTitle>Edit address</DialogTitle>
            <DialogDescription>The body is taller than the window.</DialogDescription>
          </DialogHeader>
          {native ? (
            <AddressFields id="dialog" />
          ) : (
            <Scroller mode={mode} className="-mx-(--dialog-padding) min-h-0 flex-1">
              <div className="px-(--dialog-padding) py-1">
                <AddressFields id="dialog" />
              </div>
            </Scroller>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button>Save address</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Open sheet</SheetTrigger>
        <SheetContent className={native ? undefined : 'gap-0 overflow-hidden'}>
          <SheetHeader>
            <SheetTitle>Edit address</SheetTitle>
            <SheetDescription>The body is taller than the window.</SheetDescription>
          </SheetHeader>
          {native ? (
            <div className="px-4">
              <AddressFields id="sheet" />
            </div>
          ) : (
            <Scroller mode={mode} className="min-h-0 flex-1">
              <div className="px-4 py-1">
                <AddressFields id="sheet" />
              </div>
            </Scroller>
          )}
          <SheetFooter>
            <Button>Save address</Button>
            <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function MenuDemo({ mode }: { mode: Mode }) {
  const items = COUNTRIES.map((country) => (
    <DropdownMenuItem key={country}>{country}</DropdownMenuItem>
  ));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" className="self-start" />}>Open menu</DropdownMenuTrigger>
      {mode === 'native' ? (
        <DropdownMenuContent className="max-h-72">{items}</DropdownMenuContent>
      ) : (
        <DropdownMenuContent className="overflow-hidden p-0">
          <Scroller mode={mode} className="h-72">
            <div className="p-1.25">{items}</div>
          </Scroller>
        </DropdownMenuContent>
      )}
    </DropdownMenu>
  );
}

export function SelectDemo({ mode }: { mode: Mode }) {
  const items = COUNTRIES.map((country) => (
    <SelectItem key={country} value={country}>
      {country}
    </SelectItem>
  ));
  return (
    <Select>
      <SelectTrigger aria-label="Country" className="w-60">
        <SelectValue placeholder="Select a country" />
      </SelectTrigger>
      {mode !== 'scroll-area' ? (
        <SelectContent>{items}</SelectContent>
      ) : (
        <SelectContent className="overflow-hidden">
          <Scroller mode={mode} className="h-72">
            {items}
          </Scroller>
        </SelectContent>
      )}
    </Select>
  );
}

export function ComboboxDemo({ mode }: { mode: Mode }) {
  const inArea = mode === 'scroll-area';
  const list = (
    <ComboboxList
      ref={mode === 'hidden' ? scrollFade : undefined}
      className={
        inArea ? 'max-h-none overflow-visible' : mode === 'hidden' ? 'scroll-fade-y' : undefined
      }
    >
      {(country: string) => (
        <ComboboxItem key={country} value={country}>
          {country}
        </ComboboxItem>
      )}
    </ComboboxList>
  );
  return (
    <Combobox items={COUNTRIES}>
      <ComboboxInput aria-label="Search a country" placeholder="Search a country" className="w-60" />
      <ComboboxContent>
        {inArea ? (
          <Scroller mode={mode} className="h-60">
            {list}
          </Scroller>
        ) : (
          list
        )}
      </ComboboxContent>
    </Combobox>
  );
}

/**
 * Command scrolls its selected item into view when it mounts, and that moves the
 * page too. Put the page back before the browser paints.
 */
function useKeepPageScroll() {
  useLayoutEffect(() => {
    const top = window.scrollY;
    const frame = requestAnimationFrame(() => window.scrollTo({ top, behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, []);
}

export function CommandDemo({ mode }: { mode: Mode }) {
  useKeepPageScroll();
  const inArea = mode === 'scroll-area';
  const groups = ['Go to', 'Create'].map((group) => (
    <CommandGroup key={group} heading={group}>
      {SECTIONS.map((section) => (
        <CommandItem key={section} value={`${group} ${section}`}>
          {section}
        </CommandItem>
      ))}
    </CommandGroup>
  ));
  return (
    <Command label="Command list" className="h-auto rounded-xl border">
      <CommandInput placeholder="Search" />
      {inArea ? (
        <Scroller mode={mode} className="h-60">
          <CommandList className="h-auto max-h-none overflow-visible">{groups}</CommandList>
        </Scroller>
      ) : (
        <CommandList ref={mode === 'hidden' ? scrollFade : undefined} className={mode === 'hidden' ? 'scroll-fade-y max-h-60' : 'max-h-60'}>
          {groups}
        </CommandList>
      )}
    </Command>
  );
}

export function TextareaDemo() {
  return (
    <Field>
      <FieldLabel htmlFor="scrollbar-description">Description</FieldLabel>
      <Textarea
        id="scrollbar-description"
        className="max-h-32"
        defaultValue={Array.from(
          { length: 10 },
          (_, index) => `Paragraph ${index + 1}. Thrown by hand in small batches and fired twice.`,
        ).join('\n')}
      />
    </Field>
  );
}

export function CodeDemo() {
  return (
    <CodeBlock language="typescript" filename="src/vendure-config.ts">
      {`export const config: VendureConfig = {
  apiOptions: { adminApiPath: 'admin-api', shopApiPath: 'shop-api', cors: { origin: ['https://shop.example.com', 'https://admin.example.com'], credentials: true } },
  plugins: [],
};`}
    </CodeBlock>
  );
}

export function TabsDemo({ mode }: { mode: Mode }) {
  const [current, setCurrent] = useState('Overview');
  const inArea = mode === 'scroll-area';
  const tabs = (
    <TabsNav
      aria-label="Sections"
      data-demo="tabs"
      ref={mode === 'hidden' ? scrollFade : undefined}
      className={
        inArea ? 'w-max max-w-none overflow-visible' : mode === 'hidden' ? 'scroll-fade-x' : undefined
      }
    >
      {SECTIONS.map((section) => (
        <TabsLink
          key={section}
          href={`#${section.toLowerCase().replaceAll(' ', '-')}`}
          active={section === current}
          onClick={(event) => {
            event.preventDefault();
            setCurrent(section);
            event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }}
        >
          {section}
        </TabsLink>
      ))}
    </TabsNav>
  );
  return inArea ? (
    <Scroller mode={mode} axis="x" className="max-w-full">
      {tabs}
    </Scroller>
  ) : (
    tabs
  );
}

export function TabsCard({ mode }: { mode: Mode }) {
  return (
    <Card className="max-w-2xl">
      <CardContent>
        <TabsDemo mode={mode} />
      </CardContent>
    </Card>
  );
}
