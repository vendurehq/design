"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"

import { cn } from "@vendure-io/ui/lib/utils"
import { MenuCheck, menuCheckItem, menuItemDisabled } from "../../lib/menu-item.tsx"
import { fieldSurface } from "../../lib/field-surface.ts"
import { popupMotion } from "../../lib/popup-motion.ts"
import { useFieldControlProps } from "@vendure-io/ui/components/atoms/field"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { usePopupDir } from "../../lib/popup-direction.ts"
import { usePopupAlign } from "../../lib/popup-align.ts"
import { nameFrom, useRegisteredRef } from "../../lib/control-name.ts"

/**
 * The trigger of the nearest Select. Base UI names the trigger but not the
 * list, so SelectContent reads the trigger's name from here and gives it to
 * the list.
 */
const SelectTriggerContext = React.createContext<{
  trigger: HTMLElement | null
  setTrigger: (trigger: HTMLElement | null) => void
} | null>(null)

function Select<Value, Multiple extends boolean | undefined = false>(
  props: SelectPrimitive.Root.Props<Value, Multiple>
) {
  const [trigger, setTrigger] = React.useState<HTMLElement | null>(null)
  const context = React.useMemo(() => ({ trigger, setTrigger }), [trigger])
  return (
    <SelectTriggerContext.Provider value={context}>
      <SelectPrimitive.Root {...props} />
    </SelectTriggerContext.Provider>
  )
}

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1.25", className)}
      {...props}
    />
  )
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("block min-w-0 flex-1 truncate text-start has-[>*]:flex has-[>*]:items-center has-[>*]:gap-1.5", className)}
      {...props}
    />
  )
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ref,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: "sm" | "default"
}) {
  const triggerRef = useRegisteredRef(ref, React.useContext(SelectTriggerContext)?.setTrigger)
  return (
    <SelectPrimitive.Trigger
      ref={triggerRef}
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        fieldSurface,
        "data-placeholder:text-faint-foreground flex w-fit items-center justify-between gap-0.5 px-2.5 py-2 text-sm whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-8.5 data-[size=sm]:h-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...useFieldControlProps(props)}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <ChevronDownIcon data-slot="select-chevron" className="text-muted-foreground pointer-events-none size-4 stroke-2" />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

/**
 * Base UI puts the selected item on the trigger and cuts the list at the edge
 * of the screen, so a short list near an edge shows a few items and scrolls
 * ("10" selected at the bottom of the screen hides 20 to 100 below the edge).
 * When the whole list fits on the screen, this moves it up or down just far
 * enough to show every item, inside Base UI's 10px screen margin, and drops
 * the scroll. It still covers the trigger: Base UI places a list over its
 * trigger only when the trigger is at least 20px from the edges, and the list
 * moves by no more than it ran past the edge. A list taller than the screen
 * keeps Base UI's placement and scrolls.
 */
function fitOnScreen(positioner: HTMLElement, list: HTMLElement) {
  const hidden = list.scrollHeight - list.clientHeight
  if (hidden <= 1) return
  const style = getComputedStyle(positioner)
  const marginTop = parseFloat(style.marginTop) || 0
  const marginBottom = parseFloat(style.marginBottom) || 0
  const rect = positioner.getBoundingClientRect()
  const height = rect.height + hidden
  const screen = document.documentElement.clientHeight
  if (height > screen - marginTop - marginBottom) return
  // Where the list's first item would be if the list did not scroll: the
  // selected item stays on the trigger as far as the screen allows.
  const top = Math.min(
    Math.max(rect.top - list.scrollTop, marginTop),
    screen - marginBottom - height
  )
  // `top` positions the margin box: move by the difference from now.
  const currentTop = parseFloat(style.top) || 0
  positioner.style.top = `${currentTop + top - rect.top}px`
  positioner.style.bottom = ""
  positioner.style.height = `${height}px`
  list.scrollTop = 0
  // Base UI shows its scroll arrows from scroll events: a list that no
  // longer scrolls hides them.
  list.dispatchEvent(new Event("scroll"))
}

// The field fill is translucent. In the portal it needs the same backing
// colours it had on the page, including any card or dialog around it.
function fieldBackdrop(trigger: HTMLElement) {
  const layers = []
  let base = "var(--background)"
  for (let element = trigger.parentElement; element; element = element.parentElement) {
    const color = getComputedStyle(element).backgroundColor
    if (color.endsWith(", 0)") || color.endsWith(" / 0)")) continue
    // Computed sRGB colours with alpha use rgba(). Other colour spaces use a slash.
    if (!color.startsWith("rgba") && !color.includes("/")) {
      base = color
      break
    }
    layers.push(`linear-gradient(${color}, ${color})`)
  }
  return [...layers, base].join(", ")
}

function growFromTrigger(popup: HTMLElement | null, registeredTrigger: HTMLElement | null) {
  if (!popup?.parentElement) return () => {}
  const positioner = popup.parentElement
  let origin: HTMLElement | null = null
  let field = registeredTrigger
  let placed = ""
  const setFoldTarget = (trigger: HTMLElement, box: DOMRect, popupBox: DOMRect) => {
    const chevron = trigger.querySelector("[data-slot=select-chevron]")?.getBoundingClientRect()
    if (chevron) {
      positioner.style.setProperty("--select-mark-left", `${chevron.left - popupBox.left - popup.clientLeft}px`)
      positioner.style.setProperty("--select-mark-top", `${chevron.top - popupBox.top - popup.clientTop}px`)
    }
    const radius = getComputedStyle(trigger).borderTopLeftRadius
    const inset = [
      box.top - popupBox.top,
      popupBox.right - box.right,
      popupBox.bottom - box.bottom,
      box.left - popupBox.left,
    ]
      .map((side) => `${Math.round(side * 100) / 100}px`)
      .join(" ")
    const clip = `inset(${inset} round ${radius})`
    // Writing a style is a style change, which runs this again: skip a write
    // that would only repeat the last one.
    if (clip === placed) return
    placed = clip
    popup.style.setProperty("--select-trigger-box", clip)
    popup.style.setProperty("--select-field-inset", inset)
    positioner.style.setProperty("--select-cap", `${box.height / 2}px`)
    positioner.style.setProperty("--select-top", `${box.top - popupBox.top}px`)
    positioner.style.setProperty("--select-bottom", `${popupBox.bottom - box.bottom}px`)
    positioner.style.setProperty("--select-left", `${box.left - popupBox.left}px`)
    positioner.style.setProperty("--select-right", `${popupBox.right - box.right}px`)
  }
  const place = () => {
    if (popup.dataset.side !== "none") {
      origin?.removeAttribute("data-select-origin")
      origin = null
      placed = ""
      popup.style.removeProperty("min-width")
      popup.style.removeProperty("--select-trigger-box")
      delete popup.dataset.selectFixedMark
      delete popup.dataset.selectPlaced
      return
    }
    // A dismissal returns to the original field. Picking a different value can
    // resize or move the field, so measure its new destination once on close.
    if (popup.hasAttribute("data-ending-style") || popup.hasAttribute("data-closed")) {
      const picked = popup.querySelector<HTMLElement>("[data-slot=select-item][data-selected]")
      if (field && origin && picked && picked !== origin && !popup.hasAttribute("data-picking")) {
        const row = picked.getBoundingClientRect()
        const box = field.getBoundingClientRect()
        const edge = getComputedStyle(popup).direction === "rtl" ? "right" : "left"
        const value = field.querySelector("[data-slot=select-value]")
        const text = picked.firstElementChild
        const shiftX = value && text ? value.getBoundingClientRect()[edge] - text.getBoundingClientRect()[edge] : 0
        setFoldTarget(field, box, popup.getBoundingClientRect())
        popup.style.setProperty("--select-pick-x", `${shiftX}px`)
        popup.style.setProperty("--select-pick-y", `${box.top + box.height / 2 - (row.top + row.height / 2)}px`)
        popup.setAttribute("data-picking", "")
      }
      return
    }
    popup.removeAttribute("data-picking")
    const list = popup.querySelector<HTMLElement>("[role=listbox]")
    // Base UI writes this height after placing the aligned list.
    const trigger = registeredTrigger ?? (list?.id
      ? popup.ownerDocument.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(list.id)}"]`)
      : null)
    if (!popup.style.height || !popup.offsetWidth || !trigger) return
    field = trigger
    const value = trigger.querySelector<HTMLElement>("[data-slot=select-value]")
    const item =
      popup.querySelector<HTMLElement>("[data-slot=select-item][data-selected]") ??
      popup.querySelector<HTMLElement>("[data-slot=select-item]")
    const text = item?.firstElementChild
    if (list) fitOnScreen(positioner, list)
    const rtl = getComputedStyle(popup).direction === "rtl"
    const box = trigger.getBoundingClientRect()
    const valueBox = value?.getBoundingClientRect()
    const textBox = text?.getBoundingClientRect()
    let popupBox = popup.getBoundingClientRect()
    const overhang = valueBox && textBox ? Math.max(
      0,
      rtl
        ? popupBox.right - textBox.right - (box.right - valueBox.right)
        : textBox.left - popupBox.left - (valueBox.left - box.left)
    ) : 0
    const minWidth = `calc(var(--anchor-width) + ${2 * overhang}px)`
    if (popup.style.minWidth !== minWidth) popup.style.minWidth = minWidth
    popupBox = popup.getBoundingClientRect()
    const firstPlacement = !placed
    setFoldTarget(trigger, box, popupBox)
    if (firstPlacement) {
      const fieldStyle = getComputedStyle(trigger)
      popup.style.setProperty("--select-field-backdrop", fieldBackdrop(trigger))
      popup.style.setProperty("--select-field-color", fieldStyle.backgroundColor)
      popup.style.setProperty("--select-field-border", fieldStyle.getPropertyValue("--tw-inset-ring-color"))
      if (list?.getAttribute("aria-multiselectable") !== "true") {
        origin = item
        if (origin) {
          origin.setAttribute("data-select-origin", "")
          observer.observe(origin, { attributes: true, attributeFilter: ["data-selected"] })
        }
      }
    }
    // A scrolled or edge-shifted list must keep its check beside the selected option.
    const row = origin?.getBoundingClientRect()
    popup.toggleAttribute("data-select-fixed-mark", Boolean(
      row && origin?.hasAttribute("data-selected") && list && list.scrollHeight <= list.clientHeight + 1 &&
      Math.abs(row.top + row.height / 2 - box.top - box.height / 2) < 1
    ))
    if (firstPlacement) {
      // Placement can finish after Base UI clears data-starting-style. Commit
      // both collapsed styles together before letting their transitions run.
      popup.dataset.selectPlaced = "starting"
      void positioner.offsetWidth
      popup.dataset.selectPlaced = ""
    }
  }
  const observer = new MutationObserver(place)
  observer.observe(popup, { attributes: true, attributeFilter: ["style", "data-side", "data-closed", "data-ending-style"] })
  place()
  return () => {
    observer.disconnect()
    origin?.removeAttribute("data-select-origin")
  }
}

// The popup and the three shadow slices use the same inset distances and timing.
// CSS transitions reverse from their current values when an open or close is interrupted.
const growFromTriggerMotion = cn(
  "peer/select group/select motion-safe:data-[side=none]:not-data-select-placed:[clip-path:inset(50%)]",
  "motion-safe:data-[side=none]:data-[select-placed=starting]:[clip-path:var(--select-trigger-box)] motion-safe:data-[side=none]:data-[select-placed=starting]:duration-instant motion-safe:data-[side=none]:data-starting-style:duration-instant",
  "motion-safe:data-[side=none]:shadow-none data-[side=none]:transition-[opacity,clip-path] motion-safe:data-[side=none]:duration-fold-open motion-safe:data-[side=none]:ease-soft motion-safe:data-[side=none]:data-ending-style:duration-fold-close motion-safe:data-[side=none]:data-ending-style:ease-soft",
  "motion-safe:data-[side=none]:[clip-path:inset(0_round_var(--radius-2xl))] motion-safe:data-[side=none]:data-starting-style:[clip-path:var(--select-trigger-box)] motion-safe:data-[side=none]:data-ending-style:[clip-path:var(--select-trigger-box)]",
  "motion-safe:data-[side=none]:data-starting-style:opacity-100 motion-safe:data-[side=none]:data-ending-style:opacity-100 motion-safe:data-[side=none]:data-starting-style:scale-100 motion-safe:data-[side=none]:data-ending-style:scale-100 motion-safe:data-[side=none]:data-starting-style:translate-y-0 motion-safe:data-[side=none]:data-ending-style:translate-y-0",
  // The actual field has an inset hairline. Reveal it at the trigger bounds
  // so removing the closing popup does not introduce a new outline.
  "after:pointer-events-none after:absolute after:inset-(--select-field-inset) after:z-20 after:hidden motion-safe:data-select-placed:after:block after:rounded-xl after:inset-ring after:inset-ring-(--select-field-border) after:opacity-(--select-fold) after:transition-opacity after:duration-(--select-time) after:ease-soft",
  "motion-safe:data-[side=none]:data-picking:[&_[data-select-origin]:not([data-selected])]:opacity-0",
  "motion-safe:data-[side=none]:data-picking:[&_[data-slot=select-item][data-selected]]:z-10 motion-safe:data-[side=none]:data-picking:[&_[data-slot=select-item][data-selected]]:[translate:var(--select-pick-x)_var(--select-pick-y)]"
)

// The caps keep their blur and corner radius as they move. The middle slice
// supplies the straight edges between them. The bleed leaves the shadow visible outside the panel.
const shadowSlices = {
  top: "[clip-path:inset(-4rem_-4rem_calc(100%_-_var(--select-cap))_-4rem)] translate-y-(--slice-top) transition-transform",
  middle: "[clip-path:inset(calc(var(--slice-top)_+_var(--select-cap))_-4rem_calc(var(--slice-bottom)_+_var(--select-cap))_-4rem)] transition-[clip-path]",
  bottom: "[clip-path:inset(calc(100%_-_var(--select-cap))_-4rem_-4rem_-4rem)] translate-y-[calc(-1*var(--slice-bottom))] transition-transform",
}

function SelectShadow() {
  return (
    <div
      aria-hidden="true"
      data-slot="select-shadow"
      className={cn(
        "pointer-events-none absolute inset-y-0 hidden motion-safe:peer-data-select-placed/select:block",
        "[--slice-top:calc(var(--select-fold)*var(--select-top))] [--slice-bottom:calc(var(--select-fold)*var(--select-bottom))]",
        "left-[calc(var(--select-fold)*var(--select-left))] right-[calc(var(--select-fold)*var(--select-right))] opacity-[calc(1-var(--select-fold))]",
        "transition-[left,right,opacity] duration-(--select-time) ease-soft"
      )}
    >
      {Object.entries(shadowSlices).map(([edge, motion]) => (
        <div key={edge} data-slice={edge} className={cn("absolute inset-0 rounded-2xl shadow-overlay duration-(--select-time) ease-soft", motion)} />
      ))}
    </div>
  )
}

// min-w-(--anchor-width) rather than w-(--anchor-width) so the popup can expand beyond the trigger to fit content
/**
 * By default the list opens over its trigger and grows out of it. A list
 * that opens below or above its trigger (`alignItemWithTrigger={false}`, or
 * when Base UI falls back for touch or a lack of room) opens toward the
 * centre of the screen, as a DropdownMenu does: a trigger in the right half
 * lines the list up with its right edge, one in the left half with its left
 * edge. An explicit `align` always wins.
 */
function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align,
  alignOffset = 0,
  alignItemWithTrigger = true,
  ref,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  // Force the popup to remount when the set of items changes. Base UI's Select
  // keeps an internal item registry that doesn't refresh when items change
  // while the controlled value stays the same (e.g. a value="" fire-and-forget
  // pattern used for state transitions), leaving stale items selectable.
  // Re-keying on the children's values remounts the popup so items re-register.
  // Only inspects top-level children — items nested in a SelectGroup or
  // fragment won't contribute to the key.
  const childrenKey = React.useMemo(
    () =>
      React.Children.toArray(children)
        .map((child) =>
          React.isValidElement(child)
            ? String((child.props as { value?: unknown }).value ?? child.key)
            : ""
        )
        .join("|"),
    [children]
  )

  const trigger = React.useContext(SelectTriggerContext)?.trigger ?? null
  const getTrigger = React.useCallback(() => trigger, [trigger])
  const { popupRef: alignRef, align: positionAlign } = usePopupAlign(align, side, undefined, getTrigger)

  const popupRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      alignRef(node)
      const stop = growFromTrigger(node, trigger)
      const cleanup = typeof ref === "function" ? ref(node) : undefined
      if (ref && typeof ref !== "function") ref.current = node
      return () => {
        stop()
        if (typeof cleanup === "function") cleanup()
        else if (typeof ref === "function") ref(null)
        else if (ref) ref.current = null
      }
    },
    [ref, alignRef, trigger]
  )

  const dir = usePopupDir()
  return (
    <SelectPrimitive.Portal key={childrenKey}>
      <SelectPrimitive.Positioner
        dir={dir}
        side={side}
        sideOffset={sideOffset}
        align={positionAlign}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        // Base UI gives up on placing the list over its trigger when less
        // than its min-height (100px by default) fits between the trigger
        // and the edge, and opens it beside the trigger instead. 1px keeps
        // the list over the trigger; `fitOnScreen` then moves it into view.
        className={cn(
          "isolate z-50 min-h-px [--select-fold:0] [--select-time:var(--transition-duration-fold-open)]",
          "has-[>[data-ending-style]]:[--select-time:var(--transition-duration-fold-close)] has-[>:is([data-select-placed=starting],[data-starting-style])]:[--select-time:var(--transition-duration-instant)]",
          "has-[>:is([data-select-placed=starting],[data-starting-style],[data-ending-style])]:[--select-fold:1]"
        )}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn("bg-popover text-popover-foreground shadow-overlay relative isolate z-50 max-h-(--available-height) min-w-(--anchor-width) overflow-x-hidden overflow-y-auto rounded-2xl", popupMotion, growFromTriggerMotion, className)}
          ref={popupRef}
          // A closing list is gone for assistive technology: its trigger no
          // longer points at it, and it takes no input while it fades out.
          render={(popupProps, state) => (
            <div {...popupProps} aria-hidden={state.open ? popupProps["aria-hidden"] : true} />
          )}
          {...props}
        >
          {alignItemWithTrigger && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden motion-safe:group-data-select-placed/select:block [background:var(--select-field-backdrop)] before:absolute before:inset-0 before:bg-(--select-field-color) opacity-(--select-fold) transition-opacity duration-(--select-time) ease-soft" />
          )}
          <SelectScrollUpButton />
          <SelectPrimitive.List className="p-1.25" {...nameFrom(trigger, { orSelf: true })}>
            {children}
          </SelectPrimitive.List>
          <SelectScrollDownButton />
          {alignItemWithTrigger && <SelectFoldMark />}
        </SelectPrimitive.Popup>
        {alignItemWithTrigger && <SelectShadow />}
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
      {...props}
    />
  )
}

// The two strokes share their vertex in the closed chevron. As the list
// unfolds, the first shortens and the second lengthens to form the check.
function SelectFoldMark() {
  return (
    <svg data-slot="select-fold-mark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2"
      className={cn(
        "pointer-events-none absolute top-(--select-mark-top) left-(--select-mark-left) z-20 hidden size-4 text-muted-foreground motion-safe:group-data-select-fixed-mark/select:block",
        "[--mark-open:calc(1_-_var(--select-fold))] **:transition-transform **:duration-(--select-time) **:ease-soft"
      )}>
      <g className="[translate:calc(-2px*var(--mark-open))_calc(1px*var(--mark-open))]">
        <line x1="12" y1="15" x2="3.515" y2="15" className="origin-[12px_15px] [transform:rotate(45deg)_scaleX(calc(1_-_.33*var(--mark-open)))]" />
        <line x1="12" y1="15" x2="20.485" y2="15" className="origin-[12px_15px] [transform:rotate(-45deg)_scaleX(calc(1_+_.33*var(--mark-open)))]" />
      </g>
    </svg>
  )
}

function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        menuItemDisabled,
        menuCheckItem,
        "motion-safe:group-data-select-placed/select:transition-[translate,opacity] motion-safe:group-data-select-placed/select:duration-fold-close motion-safe:group-data-select-placed/select:ease-soft",
        "group-data-select-placed/select:isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-(--select-field-color) before:content-none",
        "group-data-select-placed/select:[&:is([data-selected],:focus:not([data-disabled]))]:[background:var(--select-field-backdrop)] group-data-select-placed/select:[&:is([data-selected],:focus:not([data-disabled]))]:before:content-['']",
        "not-data-disabled:focus:bg-muted not-data-disabled:focus:text-accent-foreground not-data-[variant=destructive]:not-data-disabled:focus:**:text-accent-foreground relative flex min-h-8.5 w-full cursor-default items-center gap-2 rounded-[calc(var(--radius-2xl)-5px)] py-1.5 pe-8 ps-2 text-sm text-foreground-secondary data-selected:text-foreground outline-hidden select-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='stroke-'])]:stroke-[1.75] [&>:first-child>svg:not([class*='opacity-'])]:opacity-55 [&>:first-child>svg:not([class*='opacity-'])]:transition-opacity [&>:first-child>svg:not([class*='opacity-'])]:duration-moderate not-data-disabled:focus:[&>:first-child>svg:not([class*='opacity-'])]:opacity-85 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>
      <span data-slot="select-mark" className="pointer-events-none absolute end-2 flex size-4 items-center justify-center">
        <span className="flex motion-safe:group-data-select-fixed-mark/select:hidden"><MenuCheck /></span>
      </span>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("bg-border pointer-events-none -mx-1.25 my-1.25 h-px", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "bg-popover top-0 z-10 flex w-full cursor-default items-center justify-center py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="stroke-2" />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bg-popover bottom-0 z-10 flex w-full cursor-default items-center justify-center py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="stroke-2" />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
