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
  // ScrollBar). Up and down it keeps its overlay scrollbar.
  return (
    <ScrollRow
      render={
        <ScrollAreaPrimitive.Root
          // The viewport can shrink when max-height caps an otherwise auto-height root.
          className={cn("relative flex flex-col", className)}
          {...props}
        />
      }
      data-slot="scroll-area"
    >
      <ScrollRowViewport
        render={<ScrollAreaPrimitive.Viewport />}
        data-slot="scroll-area-viewport"
        className="focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring size-full rounded-[inherit] outline-none"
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
        "data-horizontal:hidden flex touch-none p-px select-none opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100 data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-s data-vertical:border-s-transparent",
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
