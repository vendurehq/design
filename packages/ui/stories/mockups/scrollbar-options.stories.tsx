import type { Meta, StoryObj } from '@storybook/react';
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { Button } from '../../src/components/atoms/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../src/components/atoms/card.tsx';
import { Label } from '../../src/components/atoms/label.tsx';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '../../src/components/atoms/popover.tsx';
import { Switch } from '../../src/components/atoms/switch.tsx';
import { ToggleGroup, ToggleGroupItem } from '../../src/components/atoms/toggle-group.tsx';
import { Chip } from '../../src/components/molecules/chip.tsx';
import { StatusBadge } from '../../src/components/molecules/status-badge.tsx';
import {
  CodeDemo,
  ComboboxDemo,
  CommandDemo,
  DialogDemo,
  ListDemo,
  MenuDemo,
  SECTIONS,
  SelectDemo,
  ShellDemo,
  TableDemo,
  TabsCard,
  TextareaDemo,
} from './scrollbar-demos.tsx';
import { NOTES } from './scrollbar-notes.ts';
import {
  type Bars,
  type Mode,
  modeFor,
  OPTIONS,
  type Part,
  type ScrollbarOption,
  Scroller,
  useScrollbarOption,
} from './scrollbar-options.tsx';

// Mockups for OSS-1869: the options for one scrollbar everywhere. Delete the
// `scrollbar-*` files in this folder when the chosen one is built.

const meta = {
  title: 'Mockups/Scrollbar options',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;

const FITS = {
  yes: { tone: 'success', label: 'Works as it is' },
  change: { tone: 'warning', label: 'Component must change' },
  no: { tone: 'critical', label: 'Not for this component' },
} as const;

function OptionSwitch({
  option,
  onChange,
}: {
  option: ScrollbarOption;
  onChange: (option: ScrollbarOption) => void;
}) {
  return (
    <ToggleGroup
      variant="outline"
      aria-label="Scrollbar option"
      className="flex-wrap"
      value={[option]}
      onValueChange={([next]) => next && onChange(next as ScrollbarOption)}
    >
      {Object.entries(OPTIONS).map(([key, { label }]) => (
        <ToggleGroupItem key={key} value={key}>
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function Verdict({ part, title, option }: { part: Part; title: string; option: ScrollbarOption }) {
  const [fit, text] = NOTES[part][option];
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-style-section-title">{title}</h2>
      {option !== 'today' && (
        <StatusBadge appearance="icon" tone={FITS[fit].tone}>
          {FITS[fit].label}
        </StatusBadge>
      )}
      <p className="text-muted-foreground text-sm">{text}</p>
    </div>
  );
}

function Demo({
  part,
  title,
  option,
  wide,
  children,
}: {
  part: Part;
  title: string;
  option: ScrollbarOption;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section data-part={part} className={`flex min-w-0 flex-col gap-3 ${wide ? 'lg:col-span-2' : ''}`}>
      <Verdict part={part} title={title} option={option} />
      {children}
    </section>
  );
}

function Overview({ option: initial }: { option: ScrollbarOption }) {
  const [option, setOption] = useState(initial);
  const [chosenBars, setBars] = useState<Bars>();
  const [hold, setHold] = useState(true);
  useEffect(() => setOption(initial), [initial]);
  const { nativeWidth, bars, applied } = useScrollbarOption(option, chosenBars, hold);
  const mode = (part: Part) => modeFor(option, part);
  const { summary, detail } = OPTIONS[option];

  return (
    <div className="bg-background text-foreground">
      <header className="bg-background sticky top-0 z-20 border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-style-page-title">Scrollbar options</h1>
            <OptionSwitch option={option} onChange={setOption} />
          </div>
          <p className="text-sm">
            {summary} <span className="text-muted-foreground">{detail}</span>
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-x-8 gap-y-12 px-6 py-8 lg:grid-cols-2">
        <div className="flex flex-col gap-3 text-sm lg:col-span-2">
          <p className="text-muted-foreground max-w-3xl">
            {bars === 'copy'
                ? 'You see a copy of the bars Chrome on macOS draws for a mouse user. With a trackpad, macOS hides the real ones until you scroll. To see the real ones, set System Settings > Appearance > Show scroll bars to Always, then pick Real bars.'
                : nativeWidth === 0
                  ? 'You see the real bars, and this screen hides them until you scroll. Option 2 is the exception: its bar always shows.'
                  : `You see the real bars, ${nativeWidth ?? 15}px wide on this screen. With a trackpad, macOS hides them until you scroll, except in option 2.`}
            </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ToggleGroup
              variant="outline"
              size="sm"
              aria-label="Bars in the preview"
              value={[bars]}
              onValueChange={([next]) => next && setBars(next as Bars)}
            >
              <ToggleGroupItem value="real">Real bars</ToggleGroupItem>
              <ToggleGroupItem value="copy">Copy of mouse bars</ToggleGroupItem>
            </ToggleGroup>
            <div className="flex items-center gap-2">
              <Switch id="hold-bars" checked={hold} onCheckedChange={setHold} />
              <Label htmlFor="hold-bars">
                Keep ScrollArea bars visible (normally only on hover and scroll)
              </Label>
            </div>
          </div>
        </div>

        <Fragment key={applied}>
        <section className="flex min-w-0 flex-col gap-3 lg:col-span-2">
          <div className="grid gap-x-8 gap-y-3 lg:grid-cols-2">
            <Verdict part="sidebar" title="Sidebar" option={option} />
            <Verdict part="page" title="Page" option={option} />
          </div>
          <ShellDemo page={mode('page')} sidebar={mode('sidebar')} />
        </section>
        <Demo part="table" title="Wide table" option={option} wide>
          <TableDemo mode={mode('table')} />
        </Demo>
        <Demo part="tabs" title="Section tabs that do not fit" option={option} wide>
          <TabsCard mode={mode('tabs')} />
        </Demo>
        <Demo part="list" title="Long list in a card" option={option}>
          <ListDemo mode={mode('list')} />
        </Demo>
        <Demo part="command" title="Command list" option={option}>
          <CommandDemo mode={mode('command')} />
        </Demo>
        <Demo part="dialog" title="Dialog and Sheet" option={option}>
          <DialogDemo mode={mode('dialog')} />
        </Demo>
        <Demo part="menu" title="Dropdown menu" option={option}>
          <MenuDemo mode={mode('menu')} />
        </Demo>
        <Demo part="select" title="Select" option={option}>
          <SelectDemo mode={mode('select')} />
        </Demo>
        <Demo part="combobox" title="Combobox" option={option}>
          <ComboboxDemo mode={mode('combobox')} />
        </Demo>
        <Demo part="textarea" title="Textarea" option={option}>
          <TextareaDemo />
        </Demo>
        <Demo part="code" title="Code block" option={option}>
          <CodeDemo />
        </Demo>
        </Fragment>
      </div>
    </div>
  );
}

/** Pick an option. It applies to every component on the page at once, popups included. */
export const AllOptions: StoryObj<{ option: ScrollbarOption }> = {
  args: { option: 'today' },
  argTypes: { option: { control: 'select', options: Object.keys(OPTIONS) } },
  render: ({ option }) => <Overview option={option} />,
};

function Example({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-muted-foreground text-sm">{text}</p>
      </div>
      {children}
    </section>
  );
}

function Page({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="bg-background text-foreground mx-auto flex max-w-6xl flex-col gap-8 px-6 py-8">
      <div className="flex max-w-3xl flex-col gap-2">
        <h1 className="text-style-page-title">{title}</h1>
        <p className="text-muted-foreground text-sm">{intro}</p>
      </div>
      {children}
    </div>
  );
}

/** Where the bar can go, where it cannot, and how it works without one. */
export const WithoutABar: StoryObj = {
  render: function WithoutABar() {
    useScrollbarOption('mix');
    return (
      <Page
        title="Where the bar can go"
        intro="The box still scrolls: wheel, trackpad, touch and keys all work. An edge fades while there is more behind it, and the fade is gone at the end. Try Tab and the arrow keys in each one."
      >
        <h2 className="text-style-section-title">Safe without a bar</h2>
        <div className="grid gap-8 lg:grid-cols-2">
          <Example
            title="Tab strip"
            text="Press Tab: each section takes focus and scrolls into view. A click on a cut section does the same."
          >
            <TabsCard mode="hidden" />
          </Example>
          <Example
            title="Row of chips"
            text="Each chip has a button, so Tab walks through the row and scrolls it."
          >
            <Scroller mode="hidden" axis="x">
              <div className="flex w-max gap-2 py-1">
                {SECTIONS.map((section) => (
                  <Chip key={section} onRemove={() => {}} removeLabel={`Remove ${section}`}>
                    {section}
                  </Chip>
                ))}
              </div>
            </Scroller>
          </Example>
          <Example
            title="Search list"
            text="Typing shortens the list, and the arrow keys move and scroll it."
          >
            <CommandDemo mode="hidden" />
          </Example>
          <Example
            title="Menu"
            text="The arrow keys move and scroll it, and a typed letter jumps to an item."
          >
            <MenuDemo mode="hidden" />
          </Example>
        </div>
        <h2 className="text-style-section-title">Keep a bar</h2>
        <div className="grid gap-8 lg:grid-cols-2">
          <Example
            title="Long list"
            text="Without a bar there is no thumb to drag, and nothing says that there are 36 rows. Keep a bar here, and on pages, wide tables and forms."
          >
            <ListDemo mode="hidden" />
          </Example>
          <Example
            title="The same list with a ScrollArea"
            text="A thumb to drag, the length is visible, and the rows keep their width."
          >
            <ListDemo mode="scroll-area" />
          </Example>
        </div>
      </Page>
    );
  },
};

function ShiftBox({
  title,
  text,
  mode,
  gutter,
  count,
}: {
  title: string;
  text: string;
  mode: Mode;
  gutter?: boolean;
  count: number;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width));
    if (row.current) observer.observe(row.current);
    return () => observer.disconnect();
  }, []);
  return (
    <Example title={title} text={text}>
      <Card className="gap-0 py-0">
        <Scroller
          mode={mode}
          label={title}
          className={gutter ? 'h-48 [scrollbar-gutter:stable]' : 'h-48'}
        >
          <div ref={row} data-shift={title}>
            {Array.from({ length: count }, (_, index) => (
              <div key={index} className="flex justify-between border-b px-4 py-2 text-sm">
                <span>{`Variant ${index + 1}`}</span>
                <span className="tabular-nums">{`MC-${1040 + index}`}</span>
              </div>
            ))}
          </div>
        </Scroller>
      </Card>
      <p className="text-sm tabular-nums">{`Row width: ${Math.round(width ?? 0)}px`}</p>
    </Example>
  );
}

/** What moves when a bar appears. */
export const LayoutShift: StoryObj = {
  render: function LayoutShift() {
    const [count, setCount] = useState(4);
    useScrollbarOption('standard');
    return (
      <Page
        title="What moves when a bar appears"
        intro="A classic bar takes space from the content. Add rows until the list scrolls and watch the codes on the right and the row width. With overlay bars (trackpad) nothing moves."
      >
        <Button className="self-start" onClick={() => setCount(count === 4 ? 12 : 4)}>
          {count === 4 ? 'Add 8 rows' : 'Remove 8 rows'}
        </Button>
        <div className="grid gap-8 lg:grid-cols-3">
          <ShiftBox
            title="Global rule"
            text="The rows get narrower when the bar appears."
            mode="native"
            count={count}
          />
          <ShiftBox
            title="Global rule and a reserved gutter"
            text="Nothing moves. The cost: the space stays empty while there is no bar."
            mode="native"
            gutter
            count={count}
          />
          <ShiftBox
            title="ScrollArea"
            text="Nothing moves and no space is lost."
            mode="scroll-area"
            count={count}
          />
        </div>
      </Page>
    );
  },
};

function ShadowWidget() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current || host.current.shadowRoot) return;
    host.current.attachShadow({ mode: 'open' }).innerHTML =
      '<div tabindex="0" role="region" aria-label="Web component" style="height:8rem;overflow:auto"><div style="height:24rem">Content in a shadow root</div></div>';
  }, []);
  return <div ref={host} data-foreign="shadow" className="rounded-xl border p-3 text-sm" />;
}

const FRAME =
  '<!doctype html><html lang="en"><title>Embedded page</title><body style="font:14px sans-serif;color-scheme:light"><main><h1 style="font-size:14px">Embedded page</h1><div style="height:24rem">Its own document</div></main>';

/** What a global rule does to content we do not own. */
export const ForeignContent: StoryObj = {
  render: function ForeignContent() {
    const [option, setOption] = useState<ScrollbarOption>('standard');
    const { applied } = useScrollbarOption(option);
    const tall = <div className="h-96 p-3 text-sm">Content of the widget</div>;
    return (
      <Page
        title="Content we do not own"
        intro="Extensions, editors, maps and embedded pages sit inside our page. This is what a global rule does to each. Switch the option and compare."
      >
        <OptionSwitch option={option} onChange={setOption} />
        <div key={applied} className="grid gap-8 lg:grid-cols-2">
          <Example
            title="A widget that styles its own bar with WebKit rules"
            text="It asks for a 16px bar in the brand colour. Option 1 wins: the standard colour is inherited and switches its rules off."
          >
            <div
              tabIndex={0}
              role="region"
              aria-label="Widget with its own bar"
              data-foreign="widget"
              className="[&::-webkit-scrollbar-thumb]:bg-brand h-32 overflow-auto rounded-xl border [&::-webkit-scrollbar]:w-4!"
            >
              {tall}
            </div>
          </Example>
          <Example
            title="The same widget, opted out"
            text="The widget resets scrollbar-width and scrollbar-color to auto, and its own bar is back."
          >
            <div
              tabIndex={0}
              role="region"
              aria-label="Widget that opted out"
              data-foreign="opted-out"
              data-own-scrollbar=""
              className="[&::-webkit-scrollbar-thumb]:bg-brand h-32 overflow-auto rounded-xl border [scrollbar-color:auto] [scrollbar-width:auto] [&::-webkit-scrollbar]:w-4"
            >
              {tall}
            </div>
          </Example>
          <Example
            title="A web component"
            text="Page rules do not enter a shadow root. Only the inherited colour does, so it gets our colour and keeps its own width."
          >
            <ShadowWidget />
          </Example>
          <Example title="An iframe" text="A separate document. Nothing of ours reaches it.">
            <iframe
              title="Embedded page"
              srcDoc={FRAME}
              data-foreign="iframe"
              className="h-32 w-full rounded-xl border"
            />
          </Example>
          <Example
            title="A rule on the app instead of the whole page"
            text="Popups render outside the app element. The box on the page gets the thin bar, the box in the popover keeps the browser's bar."
          >
            <div className="flex items-start gap-4">
              <div className="scoped-scrollbar flex flex-1 flex-col gap-3" data-own-scrollbar="">
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Inside the app element"
                  data-foreign="in-app"
                  className="h-32 overflow-auto rounded-xl border"
                >
                  {tall}
                </div>
                <Popover>
                  <PopoverTrigger render={<Button variant="outline" />}>Open popover</PopoverTrigger>
                  <PopoverContent data-own-scrollbar="" className="[scrollbar-color:auto]">
                    <PopoverTitle>In a portal</PopoverTitle>
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label="Inside the popover"
                      data-foreign="in-portal"
                      className="h-32 overflow-auto"
                    >
                      {tall}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </Example>
        </div>
      </Page>
    );
  },
};

const LONG = Array.from({ length: 3000 }, (_, index) => index + 1);

/** The same 3,000 rows in a plain box and in a ScrollArea. */
export const LongList: StoryObj = {
  render: function LongList() {
    useScrollbarOption('standard', undefined, false);
    return (
      <Page
        title="3,000 rows"
        intro="Scroll both. The rows are all in the page; nothing is virtualised."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          {(['native', 'scroll-area'] as const).map((mode) => (
            <Card key={mode} className="gap-0 pb-0" data-long={mode}>
              <CardHeader className="border-b">
                <CardTitle>{mode === 'native' ? 'Global rule' : 'ScrollArea'}</CardTitle>
              </CardHeader>
              <CardContent className="px-0">
                <Scroller mode={mode} label="Rows" className="h-96">
                  {LONG.map((row) => (
                    <div key={row} className="border-b px-4 py-2 text-sm tabular-nums">
                      {`Row ${row}`}
                    </div>
                  ))}
                </Scroller>
              </CardContent>
            </Card>
          ))}
        </div>
      </Page>
    );
  },
};
