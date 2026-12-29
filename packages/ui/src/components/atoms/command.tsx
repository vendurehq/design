"use client"

import * as React from "react"
import { Command as CommandPrimitive, useCommandState } from "cmdk"

import { cn } from "@vendure-io/ui/lib/utils"
import { hideScrollbar } from "../../lib/hide-scrollbar.ts"
import { MenuCheck, menuCheckItem } from "../../lib/menu-item.tsx"
import { useMessages } from "../../lib/format-messages.ts"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@vendure-io/ui/components/atoms/dialog"
import {
  InputGroup,
  InputGroupAddon,
} from "@vendure-io/ui/components/atoms/input-group"
import { SearchIcon } from "lucide-react"

function Command({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        "bg-popover text-popover-foreground flex size-full flex-col overflow-hidden rounded-xl! in-data-command-palette:rounded-3xl!",
        className
      )}
      {...props}
    />
  )
}

// jsdom, where consumers test, has no `checkVisibility`.
const isVisible = (element: Element) => element.isConnected && (element.checkVisibility?.() ?? true)

// Base UI reads the element with the focus after React applied `autoFocus` to
// the input, so it would return the focus to the input, which is gone, or to an
// element from an earlier popup. `finalFocus` turns that off below. An
// insertion effect runs before `autoFocus`. The layout effect runs before the
// effects of the consumer, so a consumer that then moves the focus wins, and a
// dialog that an item opens returns the focus to the same element.
function useReturnFocus(open: boolean | undefined) {
  const openerRef = React.useRef<Element | null>(null)
  React.useInsertionEffect(() => {
    if (open) openerRef.current = document.activeElement
  }, [open])
  React.useLayoutEffect(() => {
    const opener = openerRef.current
    if (open || !opener) return
    openerRef.current = null
    if (opener === document.body) return
    if (opener instanceof HTMLElement && isVisible(opener)) {
      opener.focus({ preventScroll: true })
      return
    }
    // The page removed the element while the palette was open.
    const place =
      [...document.querySelectorAll("h1")].find(isVisible) ?? document.querySelector("main")
    if (!place) return
    if (!place.hasAttribute("tabindex")) place.tabIndex = -1
    place.focus({ preventScroll: true })
  }, [open])
}

/**
 * The command palette. Keep it mounted and control it with `open`. On close,
 * the focus returns to the element that had it before, or to the first
 * visible `h1` if that element is gone.
 */
function CommandDialog({
  title,
  description,
  children,
  className,
  showCloseButton = false,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  /**
   * Screen-reader title of the dialog.
   * @default `messages.command.title`, "Command Palette"
   */
  title?: string
  /**
   * Screen-reader description of the dialog.
   * @default `messages.command.description`, "Search for a command to run..."
   */
  description?: string
  className?: string
  showCloseButton?: boolean
  children: React.ReactNode
}) {
  const t = useMessages("command", { title, description })
  useReturnFocus(props.open)
  return (
    <Dialog {...props}>
      <DialogHeader className="sr-only">
        <DialogTitle>{t.title}</DialogTitle>
        <DialogDescription>{t.description}</DialogDescription>
      </DialogHeader>
      {/* Keep the input fixed while results grow down. Override Dialog's
          starting styles too, so the first frame is already usable. */}
      <DialogContent
        data-command-palette=""
        // `useReturnFocus` needs `open`. Without it, Base UI returns the focus.
        finalFocus={props.open === undefined}
        className={cn(
          "shadow-overlay top-[12vh] translate-y-0 gap-0 overflow-hidden rounded-3xl! p-0 ring-0 sm:max-w-150 transition-none data-starting-style:opacity-100 motion-safe:data-starting-style:translate-y-0 motion-safe:data-starting-style:scale-none",
          className
        )}
        showCloseButton={showCloseButton}
        overlayClassName="bg-scrim-subtle transition-none data-starting-style:opacity-100 supports-backdrop-filter:backdrop-blur-[2px]"
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({
  className,
  end,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input> & {
  /**
   * Content at the end of the field, such as a `Kbd` with the key that closes
   * the palette. It sits in an end addon, so the input never runs under it.
   */
  end?: React.ReactNode
}) {
  return (
    // Unboxed: the input runs edge to edge above a hairline, with no field
    // border, fill or ring. 54px with 16px text in the palette dialog.
    <div data-slot="command-input-wrapper" className="border-border border-b">
      <InputGroup className="h-10! rounded-none! border-0! bg-transparent! pe-3.5 shadow-none! inset-ring-0! ring-0! outline-none! in-data-command-palette:h-13.5! *:data-[slot=input-group-addon]:ps-3! in-data-command-palette:*:data-[slot=input-group-addon]:ps-4.5!">
        <CommandPrimitive.Input
          data-slot="command-input"
          className={cn(
            "placeholder:text-muted-foreground w-full ps-2.5! text-sm outline-hidden in-data-command-palette:text-base disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          {...props}
        />
        <InputGroupAddon>
          <SearchIcon className="size-4 shrink-0 opacity-50" />
        </InputGroupAddon>
        {end != null && (
          <InputGroupAddon align="inline-end" className="pe-0">
            {end}
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  )
}

// Natural height follows every keystroke, even before cmdk's next measurement.
function CommandList({
  className,
  slidingHighlight = false,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List> & {
  /**
   * One highlight follows the pointer between items. Keyboard navigation
   * and the palette always update immediately. Off by default.
   */
  slidingHighlight?: boolean
}) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      data-highlight={slidingHighlight ? "slide" : undefined}
      className={cn(
        hideScrollbar,
          "max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto overscroll-contain outline-none in-data-command-palette:max-h-95 *:[[cmdk-list-sizer]]:relative *:[[cmdk-list-sizer]]:p-1",
        className
      )}
      {...props}
    >
      {slidingHighlight && <CommandHighlight />}
      {children}
    </CommandPrimitive.List>
  )
}

// The highlight lives in the list sizer, so it scrolls natively with its
// item. Let CSS retarget the transform without a frame loop or scroll writes.
function CommandHighlight() {
  const ref = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    const highlight = ref.current
    const sizer = highlight?.parentElement
    const root = sizer?.closest("[cmdk-root]")
    if (!highlight || !sizer || !root) return

    const place = () => {
      const selected = sizer.querySelector<HTMLElement>(
        '[cmdk-item][data-selected="true"]'
      )
      if (!selected) {
        delete highlight.dataset.shown
        delete highlight.dataset.sliding
        return
      }
      // Layout offsets stay relative to the list even in a transformed popup.
      let top = 0
      let left = 0
      for (
        let node: HTMLElement | null = selected;
        node && node !== sizer;
        node = node.offsetParent as HTMLElement | null
      ) {
        top += node.offsetTop
        left += node.offsetLeft
      }
      highlight.style.left = `${left}px`
      highlight.style.width = `${selected.offsetWidth}px`
      highlight.style.height = `${selected.offsetHeight}px`
      highlight.style.transform = `translateY(${top}px)`
      highlight.dataset.shown = ""
    }

    const slide = () => {
      if (highlight.dataset.shown !== undefined && highlight.dataset.sliding === undefined) {
        highlight.dataset.sliding = ""
      }
    }
    const jump = () => {
      delete highlight.dataset.sliding
    }
    root.addEventListener("pointermove", slide, true)
    root.addEventListener("keydown", jump, true)
    root.addEventListener("input", jump, true)
    place()
    const mutations = new MutationObserver(place)
    mutations.observe(sizer, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-selected", "hidden"],
    })
    const resize = new ResizeObserver(place)
    resize.observe(sizer)

    return () => {
      mutations.disconnect()
      resize.disconnect()
      root.removeEventListener("pointermove", slide, true)
      root.removeEventListener("keydown", jump, true)
      root.removeEventListener("input", jump, true)
    }
  }, [])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      role="none"
      data-slot="command-highlight"
      className="bg-muted pointer-events-none absolute top-0 left-0 rounded-sm opacity-0 forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-solid forced-colors:outline-[Highlight] in-data-command-palette:rounded-[calc(var(--radius-3xl)-8px)] data-shown:opacity-100 transition-none motion-safe:pointer-fine:data-sliding:transition-[transform] duration-fast ease-out in-data-command-palette:transition-none!"
    />
  )
}

function CommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn("py-6 text-center text-sm", className)}
      {...props}
    />
  )
}

function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        "text-foreground **:[[cmdk-group-heading]]:text-muted-foreground overflow-hidden p-1 **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium",
        className
      )}
      {...props}
    />
  )
}

// cmdk's Separator forces role="separator", which a listbox does not allow as
// a child (axe aria-required-children). This div keeps cmdk's behaviour of
// hiding while a search is active, unless alwaysRender is set.
function CommandSeparator({
  className,
  alwaysRender = false,
  ...props
}: React.ComponentProps<"div"> & { alwaysRender?: boolean }) {
  const searching = useCommandState((state) => state.search !== "")
  if (searching && !alwaysRender) {
    return null
  }
  return (
    <div
      data-slot="command-separator"
      role="none"
      className={cn("bg-border -mx-1 h-px w-auto", className)}
      {...props}
    />
  )
}

// cmdk writes data-selected="true" or "false" on every item, so the highlight
// keys on the "true" value. A checked item (`data-checked="true"`) draws the
// MenuCheck of every menu and list; the check sits in its own span, because
// MenuCheck also shows for a selected option and every cmdk item carries
// data-selected. The check hides when the item has a shortcut or a detail.
// In a CommandList with slidingHighlight, the list's highlight replaces the
// item's own fill. The highlight is the muted fill, as in every combobox,
// select and menu. In forced colors, where fills drop, the
// highlight is a Highlight outline. Palette items are 40px tall and quiet at
// rest: foreground-secondary text, with the label (CommandItemLabel) in medium
// weight. The highlighted row has the muted fill, turns its text to
// foreground and its leading icon to the brand indicator, all at once: the
// selection moves on every arrow key and keystroke, so a tint that eases
// would trail behind it.
function isChecked(value: unknown) {
  return value === true || value === "true"
}

function CommandItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "group/command-item relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[selected=true]:bg-muted not-in-data-command-palette:data-[selected=true]:text-accent-foreground not-in-data-command-palette:data-[selected=true]:**:[svg]:text-accent-foreground in-data-[highlight=slide]:data-[selected=true]:bg-transparent! not-in-data-[highlight=slide]:data-[selected=true]:forced-colors:outline-2 not-in-data-[highlight=slide]:data-[selected=true]:forced-colors:-outline-offset-2 not-in-data-[highlight=slide]:data-[selected=true]:forced-colors:outline-solid not-in-data-[highlight=slide]:data-[selected=true]:forced-colors:outline-[Highlight] in-data-command-palette:h-10 in-data-command-palette:gap-3 in-data-command-palette:rounded-[calc(var(--radius-3xl)-8px)] in-data-command-palette:px-2.5 in-data-command-palette:text-foreground-secondary in-data-command-palette:data-[selected=true]:text-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='stroke-'])]:stroke-[1.75] [&>svg:not([class*='opacity-'])]:opacity-55 not-in-data-command-palette:data-[selected=true]:[&>svg:not([class*='opacity-'])]:opacity-85 in-data-command-palette:data-[selected=true]:[&>svg:not([class*='opacity-'])]:opacity-100 in-data-command-palette:data-[selected=true]:[&>svg:not([class*='opacity-'])]:text-brand-indicator",
        className
      )}
      {...props}
    >
      {children}
      <span
        data-slot="command-item-check"
        data-checked={isChecked(props["data-checked" as keyof typeof props]) ? "" : undefined}
        className={cn(
          menuCheckItem,
          "ms-auto flex shrink-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-has-data-[slot=command-item-detail]/command-item:hidden"
        )}
      >
        <MenuCheck />
      </span>
    </CommandPrimitive.Item>
  )
}

// An item's label. In the palette it is medium weight; text after it, such as
// a hint or CommandItemDetail, keeps the regular weight.
function CommandItemLabel({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-item-label"
      className={cn("min-w-0 truncate in-data-command-palette:font-medium", className)}
      {...props}
    />
  )
}

function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn(
        "text-muted-foreground group-data-[selected=true]/command-item:text-foreground ms-auto text-xs tracking-widest",
        className
      )}
      {...props}
    />
  )
}

// Where an item lives, such as "Production · Acme", at the end of the row. It
// shows on every row, so the results can be scanned without moving the
// selection through them. It stays muted and small so the label is read
// first, and it truncates before the label does (at most 45% of the row).
function CommandItemDetail({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-item-detail"
      className={cn(
        "text-muted-foreground ms-auto max-w-[45%] min-w-0 truncate ps-3 text-xs",
        className
      )}
      {...props}
    />
  )
}

// Key hints under the list. Each direct child is one hint: Kbd keys and a
// label. The keys render at 18px here. `end` is a hint set apart at the right
// end of the footer, such as the key that toggles the palette.
function CommandFooter({
  className,
  children,
  end,
  ...props
}: React.ComponentProps<"div"> & { end?: React.ReactNode }) {
  return (
    <div
      data-slot="command-footer"
      className={cn(
        "border-border bg-muted/50 text-muted-foreground flex h-10 shrink-0 items-center gap-4 border-t px-3.5 text-xs *:flex *:items-center *:gap-1 **:data-[slot=kbd]:h-4.5 **:data-[slot=kbd]:min-w-4.5",
        className
      )}
      {...props}
    >
      {children}
      {end != null && <span data-slot="command-footer-end" className="ms-auto">{end}</span>}
    </div>
  )
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandItemLabel,
  CommandShortcut,
  CommandItemDetail,
  CommandSeparator,
  CommandFooter,
}
