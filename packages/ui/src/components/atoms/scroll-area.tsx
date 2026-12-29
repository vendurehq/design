"use client"

import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"

import { ScrollRow, ScrollRowViewport } from "@vendure-io/ui/components/molecules/scroll-row"
import { cn } from "@vendure-io/ui/lib/utils"

function ScrollArea({
  className,
  children,
  ...props
}: ScrollAreaPrimitive.Root.Props) {
  // Sideways, the area is a ScrollRow: the edge that hides content fades and
  // a mouse gets scroll buttons, so it has no horizontal scrollbar (see
  // ScrollBar). Up and down it keeps its overlay scrollbar. Base UI also
  // tracks the sideways overflow (`--scroll-area-overflow-x-*`); the row keeps
  // its own, so it works the same with or without a Base UI viewport.
  // A focus ring is drawn inside the viewport, where the row's fade would
  // fade it: the viewport's own, or that of a focused part inside it (the
  // code of a CodeBlock). While one shows, a 2px frame under it stays opaque.
  return (
    <ScrollRow
      render={<ScrollAreaPrimitive.Root {...props} />}
      data-slot="scroll-area"
      // The viewport can shrink when max-height caps an otherwise auto-height
      // root. On the row, not the root, so a consumer class merges with the
      // row's own classes.
      className={cn("relative flex flex-col", className)}
    >
      <ScrollRowViewport
        render={<ScrollAreaPrimitive.Viewport />}
        data-slot="scroll-area-viewport"
        className={cn(
          "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring size-full rounded-[inherit] outline-none",
          "[--scroll-area-ring-strip:linear-gradient(black,black)]",
          "focus-visible:data-overflow-start:[mask-image:var(--scroll-row-fade),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip)] focus-visible:data-overflow-end:[mask-image:var(--scroll-row-fade),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip)]",
          "focus-visible:[mask-position:0_0,left,right,top,bottom] focus-visible:[mask-size:100%_100%,2px_100%,2px_100%,100%_2px,100%_2px] focus-visible:[mask-repeat:no-repeat]",
          "has-focus-visible:data-overflow-start:[mask-image:var(--scroll-row-fade),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip)] has-focus-visible:data-overflow-end:[mask-image:var(--scroll-row-fade),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip),var(--scroll-area-ring-strip)]",
          "has-focus-visible:[mask-position:0_0,left,right,top,bottom] has-focus-visible:[mask-size:100%_100%,2px_100%,2px_100%,100%_2px,100%_2px] has-focus-visible:[mask-repeat:no-repeat]"
        )}
      >
        {children}
      </ScrollRowViewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollRow>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        // Overlay scrollbars: invisible at rest, fade in while the pointer is over
        // the scroll area (data-hovering) or during active scrolling (data-scrolling).
        // Base UI omits data-scrolling on programmatic scrolls, so route changes don't flash.
        // A horizontal bar never shows: the ScrollArea scrolls sideways as a
        // ScrollRow, whose fade and buttons replace it.
        "data-horizontal:hidden flex touch-none p-px select-none opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100 data-vertical:h-full data-vertical:w-2.5 data-vertical:border-s data-vertical:border-s-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="bg-border relative flex-1 rounded-full"
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar }
