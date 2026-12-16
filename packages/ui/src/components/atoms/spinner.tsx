"use client"

import * as React from "react"
import { cn } from "@vendure-io/ui/lib/utils"
import { Loader2Icon, RefreshCwIcon } from "lucide-react"
import { useMessages } from "../../lib/format-messages.ts"

// `aria-label` defaults to `messages.spinner.loading`, "Loading".
function Spinner({ className, "aria-label": ariaLabel, ...props }: React.ComponentProps<"svg">) {
  const t = useMessages("spinner", { loading: ariaLabel })
  return (
    <Loader2Icon role="status" aria-label={t.loading} className={cn("size-4 animate-spin motion-reduce:animate-none", className)} {...props} />
  )
}

/**
 * The icon of a refresh control. While `spinning`, it turns in place, 0.7s a
 * turn. When `spinning` ends, the icon finishes the turn it is in, so it never
 * jumps back to its rest position. With reduced motion it stands still.
 *
 * It is decorative in every state: put `aria-busy` on the control. A "Loading"
 * text here would join the name of a control that is named by its content. It
 * sets no size or opacity either, so the control sizes and dims it the same
 * way idle and busy.
 */
function RefreshIcon({
  spinning = false,
  className,
  ref,
  ...props
}: React.ComponentProps<"svg"> & {
  /** The reload runs. @default false */
  spinning?: boolean
}) {
  const iconRef = React.useRef<SVGSVGElement>(null)
  React.useImperativeHandle(ref, () => iconRef.current as SVGSVGElement, [])
  const [turning, setTurning] = React.useState(spinning)
  if (spinning && !turning) setTurning(true)

  // When the reload ends, the running animation is told to stop after its
  // current turn. Removing it on an `animationiteration` event would come late
  // on a busy page: the icon would already be in the next turn and jump back.
  React.useEffect(() => {
    if (!turning) return
    // jsdom, where consumers test, has no `getAnimations`.
    const turn = iconRef.current?.getAnimations?.().find((animation) => "animationName" in animation && animation.animationName === "spin")
    if (spinning) {
      // A reload that starts in the last turn carries on from the same angle.
      turn?.effect?.updateTiming({ iterations: Infinity })
      return
    }
    let current = true
    const rest = () => {
      if (current) setTurning(false)
    }
    if (turn?.effect) {
      turn.effect.updateTiming({ iterations: (turn.effect.getComputedTiming().currentIteration ?? 0) + 1 })
      // It rejects when the icon is hidden or reduced motion is switched on.
      turn.finished.then(rest, rest)
    } else rest()
    return () => {
      current = false
    }
  }, [spinning, turning])

  return (
    <RefreshCwIcon
      ref={iconRef}
      aria-hidden
      data-slot="refresh-icon"
      className={cn(turning && "animate-spin [animation-duration:var(--transition-duration-refresh-turn)] motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

export { RefreshIcon, Spinner }
