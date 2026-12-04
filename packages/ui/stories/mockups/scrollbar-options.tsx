import { ScrollArea as ScrollAreaPrimitive } from '@base-ui/react/scroll-area';
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { ScrollArea, ScrollBar } from '../../src/components/atoms/scroll-area.tsx';
import { cn } from '../../src/lib/utils.ts';
import './scrollbar-options.css';

export const OPTIONS = {
  today: {
    label: 'Today',
    summary: "The browser's own bar. Nothing styles it.",
    detail:
      'Wide and grey with a mouse, a thin overlay with a trackpad. The sidebar, the command list and the combobox list hide it already.',
  },
  standard: {
    label: '1. Standard CSS',
    summary: 'Two CSS properties in one global rule: a thin bar in our colour.',
    detail:
      'The operating system still draws it. With a trackpad it stays an overlay that takes no space. We cannot set the exact width or a hover colour.',
  },
  webkit: {
    label: '2. WebKit rules',
    summary: 'We set the width (10px), the round thumb, the space around it and a hover colour.',
    detail:
      'The standard properties switch these rules off in Chrome, Edge and Safari, so this option sets them only in Firefox. The cost: the bar is always visible and always takes 10px, with a trackpad too.',
  },
  'scroll-area': {
    label: '3. ScrollArea',
    summary: 'Our own bar, drawn over the content. It takes no space.',
    detail:
      'It shows on hover and while scrolling. Each place must be wrapped, and most components need a change inside first. A text field cannot be wrapped.',
  },
  hidden: {
    label: '4. No bar',
    summary: 'No bar. The edge fades where there is more to see.',
    detail:
      'Wheel, trackpad, touch and keyboard still scroll. What is gone is the thumb to drag and the sign of how long the content is.',
  },
  mix: {
    label: 'Recommended mix',
    summary: 'Option 1 everywhere, ScrollArea in lists and the sidebar, no bar on tabs and search lists.',
    detail:
      'One global rule covers every place nobody thought of. The ScrollArea thumb takes the same colour, so both kinds of bar look alike.',
  },
} as const;

export type ScrollbarOption = keyof typeof OPTIONS;
export type Bars = 'real' | 'copy';

/** How one component scrolls under the chosen option. */
export type Mode = 'native' | 'scroll-area' | 'hidden';

export type Part =
  | 'page'
  | 'sidebar'
  | 'table'
  | 'list'
  | 'dialog'
  | 'menu'
  | 'select'
  | 'combobox'
  | 'command'
  | 'textarea'
  | 'code'
  | 'tabs';

const MIX: Partial<Record<Part, Mode>> = {
  sidebar: 'scroll-area',
  list: 'scroll-area',
  combobox: 'hidden',
  command: 'hidden',
  tabs: 'hidden',
};

export function modeFor(option: ScrollbarOption, part: Part): Mode {
  if (option === 'scroll-area' || option === 'hidden') return option;
  return (option === 'mix' && MIX[part]) || 'native';
}

/** The width of the browser's own bar on this screen. 0 means an overlay bar. */
function measureNativeBar() {
  const probe = document.createElement('div');
  probe.dataset.ownScrollbar = '';
  probe.style.cssText = 'position:absolute;visibility:hidden;width:100px;height:100px;overflow:scroll';
  document.body.append(probe);
  const width = probe.offsetWidth - probe.clientWidth;
  probe.remove();
  return width;
}

/**
 * Sets the option on <html> while the story is open, so it reaches the popups
 * too. Give the demos `applied` as their `key`: Safari keeps the old bar of an
 * element that is already on the page when its ::-webkit-scrollbar rules change.
 */
export function useScrollbarOption(option: ScrollbarOption, chosenBars?: Bars, hold = true) {
  const [nativeWidth, setNativeWidth] = useState<number>();
  const [applied, setApplied] = useState('');
  const bars = chosenBars ?? (nativeWidth === 0 ? 'copy' : 'real');
  useLayoutEffect(() => setNativeWidth(measureNativeBar()), []);
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    dataset.scrollbarOption = option;
    dataset.scrollbarBars = bars;
    dataset.scrollAreaBars = hold ? 'held' : 'hover';
    setApplied(`${option} ${bars}`);
    return () => {
      delete dataset.scrollbarOption;
      delete dataset.scrollbarBars;
      delete dataset.scrollAreaBars;
    };
  }, [option, bars, hold]);
  return { nativeWidth, bars, applied };
}

/**
 * The `ref` of a box with a `scroll-fade-*` class. It writes how much content is
 * hidden past each edge. It writes to the element, so a scroll renders nothing.
 */
export function scrollFade(box: HTMLElement | null) {
  if (!box) return;
  const update = () => {
    const sideways = box.classList.contains('scroll-fade-x');
    const hidden = sideways
      ? box.scrollWidth - box.clientWidth
      : box.scrollHeight - box.clientHeight;
    const start = Math.min(Math.abs(sideways ? box.scrollLeft : box.scrollTop), hidden);
    box.style.setProperty('--scroll-hidden-start', `${start}px`);
    box.style.setProperty('--scroll-hidden-end', `${hidden - start}px`);
  };
  const resize = new ResizeObserver(update);
  const observe = () => {
    resize.disconnect();
    resize.observe(box);
    for (const child of box.children) resize.observe(child);
  };
  observe();
  const children = new MutationObserver(observe);
  children.observe(box, { childList: true });
  box.addEventListener('scroll', update, { passive: true });
  return () => {
    resize.disconnect();
    children.disconnect();
    box.removeEventListener('scroll', update);
  };
}

/** A scrolling box in one of the three modes. `className` sets its size. */
export function Scroller({
  mode,
  axis = 'y',
  label,
  className,
  children,
}: {
  mode: Mode;
  axis?: 'x' | 'y';
  /** Set it when nothing inside can take focus: the box becomes a tab stop. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  if (mode === 'scroll-area') {
    return (
      <ScrollArea className={cn('flex flex-col', className)}>
        {/* ScrollArea has no Content part today. Without it, a list that starts short
            and grows never gets its bar or its tab stop. */}
        <ScrollAreaPrimitive.Content>{children}</ScrollAreaPrimitive.Content>
        {axis === 'x' && <ScrollBar orientation="horizontal" />}
      </ScrollArea>
    );
  }
  return (
    <div
      ref={mode === 'hidden' ? scrollFade : undefined}
      {...(label && { role: 'region', 'aria-label': label, tabIndex: 0 })}
      className={cn(
        'focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid outline-none',
        axis === 'y' ? 'overflow-y-auto' : 'overflow-x-auto',
        mode === 'hidden' && (axis === 'y' ? 'scroll-fade-y' : 'scroll-fade-x'),
        className,
      )}
    >
      {children}
    </div>
  );
}
