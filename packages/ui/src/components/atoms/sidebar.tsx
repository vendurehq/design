"use client"

import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { useIsMobile } from "@vendure-io/ui/hooks/use-mobile"
import { cn } from "@vendure-io/ui/lib/utils"
import { hideScrollbar } from "../../lib/hide-scrollbar.ts"
import { useMessages } from "../../lib/format-messages.ts"
import { menuItem } from "../../lib/menu-item.tsx"
import { logicalSide, type PhysicalSide, warnDeprecated } from "../../lib/deprecated.ts"
import { usePopupDir } from "../../lib/popup-direction.ts"
import { Button } from "@vendure-io/ui/components/atoms/button"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@vendure-io/ui/components/atoms/hover-card"
import { Input } from "@vendure-io/ui/components/atoms/input"
import { Separator } from "@vendure-io/ui/components/atoms/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@vendure-io/ui/components/atoms/sheet"
import { Skeleton } from "@vendure-io/ui/components/atoms/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@vendure-io/ui/components/atoms/tooltip"
import { ChevronLeftIcon, ChevronsUpDownIcon, PanelLeftIcon } from "lucide-react"

const SIDEBAR_COOKIE_NAME = "sidebar_state"
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
const SIDEBAR_WIDTH = "14.5rem"
const SIDEBAR_WIDTH_MOBILE = "18rem"
const SIDEBAR_WIDTH_ICON = "3.75rem"
const SIDEBAR_KEYBOARD_SHORTCUT = "b"

type SidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

const SidebarContext = React.createContext<SidebarContextProps | null>(null)

function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }

  return context
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = React.useState(false)

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen)
  const open = openProp ?? _open
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value
      if (setOpenProp) {
        setOpenProp(openState)
      } else {
        _setOpen(openState)
      }

      // This sets the cookie to keep the sidebar state.
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`
    },
    [setOpenProp, open]
  )

  // Helper to toggle the sidebar.
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open)
  }, [isMobile, setOpen, setOpenMobile])

  // Adds a keyboard shortcut to toggle the sidebar.
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleSidebar])

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed"

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar]
  )

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        style={
          {
            "--sidebar-width": SIDEBAR_WIDTH,
            "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/sidebar-wrapper has-data-[variant=inset]:bg-sidebar flex min-h-svh w-full",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  )
}

function Sidebar({
  side: sideProp = "start",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  dir,
  mobileLabels,
  ...props
}: React.ComponentProps<"div"> & {
  /**
   * The edge the sidebar sits on. `start` and `end` follow the reading
   * direction. `left` and `right` are deprecated: use `start` or `end`.
   * They are removed in 4.0.
   */
  side?: "start" | "end" | PhysicalSide
  variant?: "sidebar" | "floating" | "inset"
  collapsible?: "offcanvas" | "icon" | "none"
  /**
   * The screen-reader title and description of the sheet the sidebar opens
   * in on a small screen. Default to `messages.sidebar` (`mobileTitle`,
   * `mobileDescription`) from `FormatProvider`, then "Sidebar" and
   * "Displays the mobile sidebar.".
   */
  mobileLabels?: { title?: string; description?: string }
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar()
  const providedDir = usePopupDir()
  const side = logicalSide("Sidebar", sideProp, dir ?? providedDir)
  const t = useMessages("sidebar", {
    mobileTitle: mobileLabels?.title,
    mobileDescription: mobileLabels?.description,
  })

  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        className={cn(
          "bg-sidebar text-sidebar-foreground flex h-full w-(--sidebar-width) flex-col",
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className="bg-sidebar text-sidebar-foreground w-(--sidebar-width) p-0 [&>button]:hidden"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
            } as React.CSSProperties
          }
          side={side}
        >
          <div className="sr-only">
            <SheetHeader>
              <SheetTitle>{t.mobileTitle}</SheetTitle>
              <SheetDescription>{t.mobileDescription}</SheetDescription>
            </SheetHeader>
          </div>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    )
  }

  // The sidebar's flex order follows its side, not its place in the markup,
  // so the gap that keeps its width sits on the same side as the fixed
  // container: at the start of the line for the start side, at the end for
  // the end side, in either direction.
  return (
    <div
      className="group peer text-sidebar-foreground hidden md:block data-[side=start]:order-first data-[side=end]:order-last"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        data-slot="sidebar-gap"
        className={cn(
          "relative w-(--sidebar-width) bg-transparent transition-[width] duration-slow ease-drawer motion-reduce:transition-none",
          "group-data-[collapsible=offcanvas]:w-0",
          "group-data-[side=end]:rotate-180",
          variant === "floating" || variant === "inset"
            ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
        )}
      />
      <div
        data-slot="sidebar-container"
        data-side={side}
        className={cn(
          "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[inset-inline-start,inset-inline-end,width] duration-slow ease-drawer motion-reduce:transition-none data-[side=start]:start-0 data-[side=start]:group-data-[collapsible=offcanvas]:start-[calc(var(--sidebar-width)*-1)] data-[side=end]:end-0 data-[side=end]:group-data-[collapsible=offcanvas]:end-[calc(var(--sidebar-width)*-1)] md:flex",
          // Adjust the padding for floating and inset variants.
          variant === "floating" || variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=start]:border-e group-data-[side=end]:border-s",
          className
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="bg-sidebar group-data-[variant=floating]:ring-sidebar-border flex size-full flex-col group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-control group-data-[variant=floating]:ring-1"
        >
          {children}
        </div>
      </div>
    </div>
  )
}

function SidebarTrigger({
  className,
  onClick,
  label,
  ...props
}: React.ComponentProps<typeof Button> & {
  /**
   * Screen-reader text of the button.
   * @default `messages.sidebar.toggle`, "Toggle Sidebar"
   */
  label?: string
}) {
  const { toggleSidebar } = useSidebar()
  const t = useMessages("sidebar", { toggle: label })

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn(className)}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
    >
      <PanelLeftIcon />
      <span className="sr-only">{t.toggle}</span>
    </Button>
  )
}

function SidebarRail({
  className,
  label,
  ...props
}: React.ComponentProps<"button"> & {
  /**
   * Accessible name and tooltip of the rail.
   * @default `messages.sidebar.toggle`, "Toggle Sidebar"
   */
  label?: string
}) {
  const { toggleSidebar } = useSidebar()
  const t = useMessages("sidebar", { toggle: label })

  return (
    <button
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label={t.toggle}
      tabIndex={-1}
      onClick={toggleSidebar}
      title={t.toggle}
      className={cn(
        "hover:after:bg-sidebar-border absolute inset-y-0 z-20 hidden w-4 transition-[inset-inline-start,inset-inline-end,translate,background-color] ease-drawer group-data-[side=start]:-end-4 group-data-[side=end]:start-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] sm:flex ltr:-translate-x-1/2 rtl:translate-x-1/2",
        "in-data-[side=start]:ltr:cursor-w-resize in-data-[side=start]:rtl:cursor-e-resize in-data-[side=end]:ltr:cursor-e-resize in-data-[side=end]:rtl:cursor-w-resize",
        "[[data-side=start][data-state=collapsed]_&]:ltr:cursor-e-resize [[data-side=start][data-state=collapsed]_&]:rtl:cursor-w-resize [[data-side=end][data-state=collapsed]_&]:ltr:cursor-w-resize [[data-side=end][data-state=collapsed]_&]:rtl:cursor-e-resize",
        "hover:group-data-[collapsible=offcanvas]:bg-sidebar group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:start-full",
        "[[data-side=start][data-collapsible=offcanvas]_&]:-end-2",
        "[[data-side=end][data-collapsible=offcanvas]_&]:-start-2",
        className
      )}
      {...props}
    />
  )
}

function SidebarInset({
  className,
  render,
  ...props
}: useRender.ComponentProps<"main">) {
  // The inset variant is our recessed content pane, built on the surface ramp: it
  // steps up to --surface while the wrapper stays on --background, so the shell
  // recedes and cards (--surface-raised) lift off the pane. A border carries the
  // tier in light mode where the ramp collapses to white; flat by design, no drop
  // shadow (see AGENTS.md "flat look"). The default variant stays flush on canvas.
  // The pane drops its margin on the sidebar's side. `side` is logical, as
  // for Sheet: in right-to-left the start side is the right edge.
  return useRender({
    defaultTagName: "main",
    props: mergeProps<"main">(
      {
        className: cn(
          "bg-background relative flex w-full flex-1 flex-col md:peer-data-[variant=inset]:bg-surface md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:peer-data-[side=start]:ms-0 md:peer-data-[variant=inset]:peer-data-[side=end]:me-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border/60",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-inset",
    },
  })
}

function SidebarInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn("bg-background h-8 w-full", className)}
      {...props}
    />
  )
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  )
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  )
}

function SidebarSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("bg-sidebar-border mx-2 w-auto", className)}
      {...props}
    />
  )
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        hideScrollbar,
          "flex min-h-0 flex-1 flex-col gap-1 overflow-auto group-data-[collapsible=icon]:overflow-hidden",
        className
      )}
      {...props}
    />
  )
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col px-2.5 py-2", className)}
      {...props}
    />
  )
}

function SidebarGroupLabel({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div"> & React.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "text-muted-foreground h-5.5 overflow-hidden rounded-md px-2.5 text-xs leading-4.5 font-medium whitespace-nowrap transition-[height,opacity] duration-slow ease-height motion-reduce:transition-opacity group-data-[collapsible=icon]:h-0 group-data-[collapsible=icon]:opacity-0 focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring [&>svg]:size-4 [&>svg:not([class*='stroke-'])]:stroke-[1.75] flex shrink-0 items-start outline-hidden [&>svg]:shrink-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-group-label",
      sidebar: "group-label",
    },
  })
}

function SidebarGroupAction({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground absolute top-3.5 end-3 w-5 rounded-md p-0 focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring [&>svg]:size-4 [&>svg:not([class*='stroke-'])]:stroke-[1.75] flex aspect-square items-center justify-center outline-hidden transition-transform [&>svg]:shrink-0 after:absolute after:-inset-2 md:after:hidden group-data-[collapsible=icon]:hidden",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-group-action",
      sidebar: "group-action",
    },
  })
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("w-full text-sm", className)}
      {...props}
    />
  )
}

function SidebarMenu({
  className,
  slidingIndicator = true,
  children,
  ...props
}: React.ComponentProps<"ul"> & {
  /**
   * Draws the active item's highlight as one raised pill that slides from item
   * to item when the active item changes. On by default. Set it to false to
   * have each item mark itself with a fill and a leading bar instead.
   */
  slidingIndicator?: boolean
}) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      data-active-indicator={slidingIndicator ? "pill" : undefined}
      className={cn("relative flex w-full min-w-0 flex-col gap-px", className)}
      {...props}
    >
      {slidingIndicator && <SidebarMenuIndicator />}
      {children}
    </ul>
  )
}

// The sliding pill of a SidebarMenu. It follows the menu's active
// SidebarMenuButton: a MutationObserver catches data-active moving between
// items and a ResizeObserver catches layout changes (a sub-menu opening above
// the active item). The pill moves with transform and height on the drawer
// curve; it only transitions after its first placement, so it does not glide
// in on load. Reduced motion keeps the fade and drops the slide.
function SidebarMenuIndicator() {
  const ref = React.useRef<HTMLLIElement>(null)

  React.useLayoutEffect(() => {
    const indicator = ref.current
    const menu = indicator?.parentElement
    if (!indicator || !menu) {
      return
    }

    const place = () => {
      const active = menu.querySelector<HTMLElement>(
        '[data-slot="sidebar-menu-button"][data-active]'
      )
      if (!active) {
        delete indicator.dataset.shown
        return
      }
      // Layout offsets, not client rects: they ignore transforms such as the
      // mobile sheet sliding in.
      let top = 0
      for (
        let node: HTMLElement | null = active;
        node && node !== menu;
        node = node.offsetParent as HTMLElement | null
      ) {
        top += node.offsetTop
      }
      // A pill that appears (the first active item of this menu, or one
      // coming back from another menu or a sub-item) fades in place: only a
      // pill already on show slides to the new item.
      const appearing = !("shown" in indicator.dataset)
      if (appearing) {
        indicator.style.transitionProperty = "opacity"
      }
      indicator.style.transform = `translateY(${top}px)`
      indicator.style.height = `${active.offsetHeight}px`
      indicator.dataset.shown = ""
      if (appearing) {
        // Commit the jump before the slide comes back.
        void indicator.offsetHeight
        indicator.style.transitionProperty = ""
      }
    }

    place()
    const frame = requestAnimationFrame(() => {
      indicator.dataset.ready = ""
    })
    const mutations = new MutationObserver(place)
    mutations.observe(menu, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-active"],
    })
    const resize = new ResizeObserver(place)
    resize.observe(menu)

    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      resize.disconnect()
    }
  }, [])

  return (
    <li
      ref={ref}
      aria-hidden="true"
      data-slot="sidebar-menu-indicator"
      data-sidebar="menu-indicator"
      className="bg-surface-raised border-sidebar-border shadow-control pointer-events-none absolute inset-x-0 top-0 rounded-lg border opacity-0 data-shown:opacity-100 data-ready:[transition:transform_var(--transition-duration-sidebar-pill)_var(--ease-drawer),height_var(--transition-duration-sidebar-pill)_var(--ease-drawer),opacity_var(--transition-duration-moderate)_var(--ease-soft)] motion-reduce:data-ready:transition-opacity"
    />
  )
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  )
}

// By default the menu's sliding pill marks the active item, so the item drops
// its own fill and bar. In a SidebarMenu with slidingIndicator={false} (or a
// button outside a SidebarMenu), hover and active share the sidebar-accent
// fill, so the active item also gets a sidebar-primary bar on its leading edge.
// An active SidebarMenuSubButton never gets the pill or a bar: it keeps its
// fill, and the guide line of its sub-list already runs next to it. The active
// icon takes brand-indicator.
//
// For the current page exactly one icon takes brand-indicator. An active
// SidebarMenuSubButton lights its own leading icon. A group with
// hasActiveChild lights its icon too, except while an active sub-button with
// an icon is shown inside the same menu item (the :has() selector below): then
// the sub-button's icon is the one. In the icon rail the sub-buttons are
// hidden, so the group's icon is lit regardless.
//
// The icon rail keeps every button at full width and its padding unchanged:
// the icon stays where it is (centred in the rail) and the label fades out,
// clipped by the narrowing rail, instead of the button shrinking to a square.
// Only the label fades: a direct span that is an Avatar, or that wraps an icon
// or an image, is media and stays visible in the rail.
const sidebarMenuButtonVariants = cva(
  "before:bg-sidebar-primary relative before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:opacity-0 data-active:before:opacity-100 in-data-[active-indicator=pill]:before:hidden in-data-[active-indicator=pill]:data-active:bg-transparent! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm transition-[width,height,padding,background-color,color] duration-fast ease-default motion-reduce:transition-none group-has-data-[sidebar=menu-action]/menu-item:pe-8 focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring font-medium peer/menu-button flex w-full items-center overflow-hidden outline-hidden group/menu-button disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:first-of-type]:truncate [&>span]:transition-opacity [&>span]:duration-moderate group-data-[collapsible=icon]:[&>span:not([data-slot=avatar]):not(:has(svg,img))]:opacity-0 group-data-[collapsible=icon]:[&>span]:duration-fast [&_svg]:size-4 [&>svg:first-child]:[stroke-width:1.75] [&>svg:first-child]:opacity-55 [&>svg:first-child]:transition-[opacity,color] [&>svg:first-child]:duration-normal hover:[&>svg:first-child]:opacity-85 data-active:[&>svg:first-child]:opacity-100 data-active:[&>svg:first-child]:text-brand-indicator data-has-active-child:not-group-has-[[data-slot=sidebar-menu-sub-button][data-active]>svg:first-child]/menu-item:[&>svg:first-child]:opacity-100 data-has-active-child:not-group-has-[[data-slot=sidebar-menu-sub-button][data-active]>svg:first-child]/menu-item:[&>svg:first-child]:text-brand-indicator group-data-[collapsible=icon]:data-has-active-child:[&>svg:first-child]:opacity-100 group-data-[collapsible=icon]:data-has-active-child:[&>svg:first-child]:text-brand-indicator [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        outline:
          "bg-background hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ring ring-sidebar-border hover:ring-sidebar-accent",
      },
      size: {
        default: "h-8 text-sm",
        sm: "h-7 text-xs",
        // In the rail, center the leading media in one column regardless of its width.
        lg: "h-12 px-2 text-sm group-data-[collapsible=icon]:grid group-data-[collapsible=icon]:grid-flow-col group-data-[collapsible=icon]:grid-rows-1 group-data-[collapsible=icon]:grid-cols-[--spacing(6)] group-data-[collapsible=icon]:[&>:first-child]:justify-self-center",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function SidebarMenuButton({
  render,
  active: activeProp,
  isActive,
  hasActiveChild = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    active?: boolean
    /** @deprecated Use `active`. Removed in 4.0. */
    isActive?: boolean
    /**
     * Set it on the button of every group that holds the current page, whether
     * or not the current item has an icon. For the current page exactly one
     * icon takes the active colour, and the sidebar picks it: the current
     * item's own icon when it has one, otherwise this group's icon. The group's
     * icon also takes it when the group is closed (its items are not mounted)
     * and in the icon rail (its items are hidden). The group gets no fill and
     * no bar.
     */
    hasActiveChild?: boolean
    tooltip?: string | React.ComponentProps<typeof TooltipContent>
  } & VariantProps<typeof sidebarMenuButtonVariants>) {
  if (isActive !== undefined) warnDeprecated("SidebarMenuButton", "isActive", "active")
  const active = activeProp ?? isActive ?? false
  const { isMobile, state } = useSidebar()
  const comp = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(sidebarMenuButtonVariants({ variant, size }), className),
      },
      props
    ),
    render: !tooltip ? render : <TooltipTrigger render={render} />,
    state: {
      slot: "sidebar-menu-button",
      sidebar: "menu-button",
      size,
      active,
      "has-active-child": hasActiveChild,
    },
  })

  if (!tooltip) {
    return comp
  }

  if (typeof tooltip === "string") {
    tooltip = {
      children: tooltip,
    }
  }

  return (
    <Tooltip>
      {comp}
      <TooltipContent
        side="inline-end"
        align="center"
        // Clears the rail: the button ends one group padding (8px) short of
        // the rail edge, and the label sits 8px beyond that edge.
        sideOffset={16}
        hidden={state !== "collapsed" || isMobile}
        {...tooltip}
      />
    </Tooltip>
  )
}

// The account or user switch at the top or bottom of the sidebar: media (an
// Avatar), a SidebarIdentityText (a title over a caption) and an up/down
// chevron. Render it as the trigger of the menu it opens:
// <DropdownMenuTrigger render={<SidebarIdentityButton />}>. It takes the fill
// while that menu is open: a Base UI trigger marks that with data-popup-open,
// not data-open. The muted avatar fill is translucent and darkens on that fill,
// so default initials take the sidebar text colour to keep their contrast. A
// fallback with its own colour (no text-muted-foreground) keeps it. In the
// icon rail the text and the chevron fade like a label and the media stays;
// both stay mounted, so the button keeps its accessible name in the rail.
function SidebarIdentityButton({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SidebarMenuButton>, "size">) {
  return (
    <SidebarMenuButton
      size="lg"
      className={cn(
        "data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground [&_[data-slot=avatar-fallback].text-muted-foreground]:text-sidebar-foreground",
        className
      )}
      {...props}
    >
      {children}
      <ChevronsUpDownIcon
        data-slot="sidebar-identity-chevron"
        aria-hidden="true"
        className="text-muted-foreground ms-auto stroke-2 transition-opacity duration-moderate group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:duration-fast"
      />
    </SidebarMenuButton>
  )
}

// The two lines of a SidebarIdentityButton. Also fits the identity row at the
// top of the menu it opens. The text fades in the icon rail even when the
// title holds an icon, which the generic label fade of SidebarMenuButton skips.
function SidebarIdentityText({
  title,
  caption,
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "title" | "children"> & {
  title: React.ReactNode
  caption?: React.ReactNode
}) {
  return (
    <span
      data-slot="sidebar-identity-text"
      className={cn(
        "grid min-w-0 flex-1 text-start text-sm leading-tight transition-opacity duration-moderate group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:duration-fast",
        className
      )}
      {...props}
    >
      <span data-slot="sidebar-identity-title" className="truncate font-semibold">
        {title}
      </span>
      {caption ? (
        <span
          data-slot="sidebar-identity-caption"
          className="text-muted-foreground truncate text-xs font-normal"
        >
          {caption}
        </span>
      ) : null}
    </span>
  )
}

function SidebarMenuAction({
  className,
  render,
  showOnHover = false,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    showOnHover?: boolean
  }) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground peer-hover/menu-button:text-sidebar-accent-foreground absolute top-1.5 end-1 aspect-square w-5 rounded-md p-0 peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring [&>svg]:size-4 [&>svg:not([class*='stroke-'])]:stroke-[1.75] flex items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0",
          showOnHover &&
            "peer-data-active/menu-button:text-sidebar-accent-foreground group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 aria-expanded:opacity-100 md:opacity-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-menu-action",
      sidebar: "menu-action",
    },
  })
}

function SidebarMenuBadge({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "text-sidebar-foreground peer-hover/menu-button:text-sidebar-accent-foreground peer-data-active/menu-button:text-sidebar-accent-foreground pointer-events-none absolute end-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium tabular-nums select-none group-data-[collapsible=icon]:hidden peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1",
        className
      )}
      {...props}
    />
  )
}

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean
}) {
  // Random width between 50 to 90%.
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`
  })

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && (
        <Skeleton
          className="size-4 rounded-md"
          data-sidebar="menu-skeleton-icon"
        />
      )}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  )
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "border-sidebar-border mx-3.5 flex min-w-0 translate-x-px rtl:-translate-x-px flex-col gap-1 border-s px-2.5 py-0.5 group-data-[collapsible=icon]:hidden",
        className
      )}
      {...props}
    />
  )
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  )
}

function SidebarMenuSubButton({
  render,
  size: sizeProp = "default",
  active: activeProp,
  isActive,
  className,
  ...props
}: useRender.ComponentProps<"a"> &
  React.ComponentProps<"a"> & {
    /** `md` is deprecated: use `default`. It is removed in 4.0. */
    size?: "sm" | "default" | "md"
    active?: boolean
    /** @deprecated Use `active`. Removed in 4.0. */
    isActive?: boolean
  }) {
  if (isActive !== undefined) warnDeprecated("SidebarMenuSubButton", "isActive", "active")
  if (sizeProp === "md") warnDeprecated("SidebarMenuSubButton", 'size="md"', 'size="default"')
  const active = activeProp ?? isActive ?? false
  const size = sizeProp === "md" ? "default" : sizeProp
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "relative text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground [&>svg]:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground h-7 gap-2 rounded-md px-2 focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring [&>svg]:opacity-55 [&>svg]:transition-opacity [&>svg]:duration-normal hover:[&>svg]:opacity-85 data-active:[&>svg]:opacity-100 data-active:[&>svg]:text-brand-indicator data-[size=default]:text-sm data-[size=sm]:text-xs [&>svg]:size-4 flex min-w-0 -translate-x-px rtl:translate-x-px items-center overflow-hidden outline-hidden group-data-[collapsible=icon]:hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:shrink-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-menu-sub-button",
      sidebar: "menu-sub-button",
      size,
      active,
    },
  })
}

// The icon rail's flyout: hover or focus a group's icon and a card beside the
// rail shows the group's title, a separator and its items. Use it for a group
// whose items the rail hides. The card's title row is centred on the trigger,
// so the title reads as the icon's label, and the card still flips to the other
// side or shifts along the rail when it would leave the viewport.
//
// <SidebarMenuFlyout>
//   <SidebarMenuFlyoutTrigger hasActiveChild><CartIcon /><span>Sales</span></SidebarMenuFlyoutTrigger>
//   <SidebarMenuFlyoutContent label="Sales">
//     <SidebarMenuFlyoutItem render={<Link to="/orders" />} active>Orders</SidebarMenuFlyoutItem>
//   </SidebarMenuFlyoutContent>
// </SidebarMenuFlyout>

// The card's padding and its title row's height. The title row is centred on
// the trigger from these, whatever the trigger's height.
const FLYOUT_PADDING = 5
const FLYOUT_LABEL_HEIGHT = 34

function SidebarMenuFlyout(props: React.ComponentProps<typeof HoverCard>) {
  return <HoverCard {...props} />
}

/**
 * A SidebarMenuButton that opens the flyout. It takes the button's props, plus
 * the hover delays of the card. The flyout opens only in the icon rail, like
 * the rail's tooltips: on the expanded sidebar and on mobile it is a plain
 * button.
 */
function SidebarMenuFlyoutTrigger({
  delay,
  closeDelay,
  ...props
}: Omit<React.ComponentProps<typeof SidebarMenuButton>, "tooltip"> &
  Pick<React.ComponentProps<typeof HoverCardTrigger>, "delay" | "closeDelay">) {
  const { isMobile, state } = useSidebar()
  if (state !== "collapsed" || isMobile) {
    return <SidebarMenuButton {...props} />
  }
  return (
    <HoverCardTrigger
      delay={delay}
      closeDelay={closeDelay}
      render={<SidebarMenuButton {...props} />}
    />
  )
}

/**
 * The card. `label` is the group's title: it sits on the trigger's centre
 * line, above a separator and the items.
 */
function SidebarMenuFlyoutContent({
  label,
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof HoverCardContent>,
  "side" | "align" | "alignOffset" | "sideOffset"
> & { label: React.ReactNode }) {
  return (
    <HoverCardContent
      side="inline-end"
      align="start"
      // Moves the card up by its padding plus half the height difference
      // between the title row and the trigger.
      alignOffset={({ anchor }) =>
        (anchor.height - FLYOUT_LABEL_HEIGHT) / 2 - FLYOUT_PADDING
      }
      // Clears the rail by the same 8px as the rail's tooltips.
      sideOffset={16}
      className={cn("flex w-auto min-w-40 flex-col rounded-2xl p-1.25", className)}
      {...props}
    >
      <div
        data-slot="sidebar-menu-flyout-label"
        className="text-foreground flex h-8.5 shrink-0 items-center px-2 text-sm font-medium"
      >
        {label}
      </div>
      <div
        data-slot="sidebar-menu-flyout-separator"
        role="presentation"
        className="bg-border -mx-1.25 my-1.25 h-px shrink-0"
      />
      {children}
    </HoverCardContent>
  )
}

/**
 * One item of the flyout, a link by default. Compose a router link with
 * `render`. `active` sets aria-current="page"; a router link that sets it
 * itself does not need `active`.
 */
function SidebarMenuFlyoutItem({
  render,
  active,
  className,
  ...props
}: useRender.ComponentProps<"a"> & { active?: boolean }) {
  return useRender({
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      {
        ...(active !== undefined && {
          "aria-current": active ? ("page" as const) : undefined,
        }),
        className: cn(
          menuItem,
          "hover:bg-muted hover:text-accent-foreground aria-[current=page]:text-foreground aria-[current=page]:font-medium [&>span:last-child]:min-w-0 [&>span:last-child]:truncate",
          className
        ),
      },
      props
    ),
    state: {
      slot: "sidebar-menu-flyout-item",
      sidebar: "menu-flyout-item",
    },
  })
}

type SidebarLevelsContextProps = {
  level: string
  ready: boolean
  order: string[]
}

const SidebarLevelsContext =
  React.createContext<SidebarLevelsContextProps | null>(null)

/**
 * Holds the levels of a drill-down sidebar: one `SidebarLevel` per level, as
 * direct children, in order from the first level to the deepest. Exactly one level shows: the one
 * whose `value` is `level`. The consumer controls `level` (it follows the
 * route). Going deeper slides the new level in from the end side and the old
 * one out to the start side; going back slides the other way. Hidden levels
 * are inert. When focus was in the sidebar, it moves to the new level's first
 * item, and on the way back to the item that opened the level.
 */
function SidebarLevels({
  level,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** The `value` of the `SidebarLevel` that shows. */
  level: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  // The order of the levels says which way to slide.
  const order = React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<{ value?: unknown }>(child) &&
    typeof child.props.value === "string"
      ? [child.props.value]
      : []
  )
  const orderRef = React.useRef(order)
  orderRef.current = order
  const [ready, setReady] = React.useState(false)
  const previous = React.useRef(level)
  // The item that opened each level, so going back can return focus to it.
  const openers = React.useRef(new Map<string, HTMLElement>())

  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  React.useLayoutEffect(() => {
    const from = previous.current
    previous.current = level
    const root = ref.current
    if (from === level || !root) {
      return
    }
    const focused = document.activeElement
    if (!(focused instanceof HTMLElement) || !root.contains(focused)) {
      return
    }
    const deeper =
      orderRef.current.indexOf(level) > orderRef.current.indexOf(from)
    const panel = root.querySelector<HTMLElement>(
      `[data-slot="sidebar-level"][data-value="${CSS.escape(level)}"]`
    )
    if (!panel) {
      return
    }
    if (deeper) {
      openers.current.set(level, focused)
    }
    const opener = deeper ? undefined : openers.current.get(from)
    const target =
      opener && panel.contains(opener)
        ? opener
        : panel.querySelector<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
    target?.focus({ preventScroll: true })
  }, [level])

  // A new value each render is fine: the levels re-render with this one anyway.
  const value = { level, ready, order }

  return (
    <SidebarLevelsContext.Provider value={value}>
      <div
        ref={ref}
        data-slot="sidebar-levels"
        data-sidebar="levels"
        className={cn("relative min-h-0 flex-1 overflow-hidden", className)}
        {...props}
      >
        {children}
      </div>
    </SidebarLevelsContext.Provider>
  )
}

/**
 * One level of `SidebarLevels`. Put its groups and menus inside, and start a
 * second level with `SidebarLevelBack`. Each level has its own menus, so the
 * active pill never slides from one level to the other.
 */
function SidebarLevel({
  value,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** Names the level; `SidebarLevels` shows the level whose value is `level`. */
  value: string
}) {
  const context = React.useContext(SidebarLevelsContext)
  if (!context) {
    throw new Error("SidebarLevel must be used within SidebarLevels.")
  }
  const { level, ready, order } = context
  const index = order.indexOf(value)
  const activeIndex = order.indexOf(level)
  const state =
    value === level ? "active" : index < activeIndex ? "before" : "after"

  return (
    <div
      data-slot="sidebar-level"
      data-sidebar="level"
      data-value={value}
      data-state={state}
      data-ready={ready ? "" : undefined}
      inert={state !== "active"}
      className={cn(
        hideScrollbar,
          "absolute inset-0 flex min-h-0 flex-col gap-1 overflow-y-auto group-data-[collapsible=icon]:overflow-hidden",
        "data-[state=before]:-translate-x-10 rtl:data-[state=before]:translate-x-10 data-[state=after]:translate-x-10 rtl:data-[state=after]:-translate-x-10",
        "data-[state=before]:invisible data-[state=after]:invisible data-[state=before]:opacity-0 data-[state=after]:opacity-0 data-[state=before]:blur-[2px] data-[state=after]:blur-[2px] data-[state=before]:pointer-events-none data-[state=after]:pointer-events-none",
        "data-ready:[transition:translate_var(--transition-duration-slow)_var(--ease-drawer),opacity_var(--transition-duration-normal)_var(--ease-soft),filter_var(--transition-duration-normal)_var(--ease-soft),visibility_0s]",
        "data-ready:data-[state=before]:[transition:translate_var(--transition-duration-slow)_var(--ease-drawer),opacity_var(--transition-duration-moderate)_var(--ease-soft),filter_var(--transition-duration-moderate)_var(--ease-soft),visibility_0s_linear_var(--transition-duration-slow)]",
        "data-ready:data-[state=after]:[transition:translate_var(--transition-duration-slow)_var(--ease-drawer),opacity_var(--transition-duration-moderate)_var(--ease-soft),filter_var(--transition-duration-moderate)_var(--ease-soft),visibility_0s_linear_var(--transition-duration-slow)]",
        "motion-reduce:translate-x-0! motion-reduce:blur-none!",
        className
      )}
      {...props}
    />
  )
}

/**
 * The first row of a second level: a chevron and the area's name. It returns
 * to the level before; the consumer changes `level` in `onClick` (or renders
 * a link with `render`). In the icon rail only the chevron shows: give it a
 * `tooltip` that says where it goes.
 */
function SidebarLevelBack({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SidebarMenuButton>) {
  return (
    <SidebarMenuButton
      data-sidebar="level-back"
      className={cn(
        "text-sidebar-accent-foreground mb-2 font-semibold [&>svg:first-child]:transition-[opacity,translate] [&>svg:first-child]:duration-normal [&>svg:first-child]:ease-out motion-safe:pointer-fine:hover:[&>svg:first-child]:-translate-x-0.5 motion-safe:pointer-fine:rtl:hover:[&>svg:first-child]:translate-x-0.5",
        className
      )}
      {...props}
    >
      <ChevronLeftIcon className="rtl:rotate-180" />
      <span>{children}</span>
    </SidebarMenuButton>
  )
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarIdentityButton,
  SidebarIdentityText,
  SidebarInput,
  SidebarInset,
  SidebarLevel,
  SidebarLevelBack,
  SidebarLevels,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuFlyout,
  SidebarMenuFlyoutContent,
  SidebarMenuFlyoutItem,
  SidebarMenuFlyoutTrigger,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
}
