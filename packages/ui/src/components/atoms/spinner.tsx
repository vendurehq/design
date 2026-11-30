"use client"

import { cn } from "@vendure-io/ui/lib/utils"
import { Loader2Icon } from "lucide-react"
import { useMessages } from "../../lib/format-messages.ts"

// `aria-label` defaults to `messages.spinner.loading`, "Loading".
function Spinner({ className, "aria-label": ariaLabel, ...props }: React.ComponentProps<"svg">) {
  const t = useMessages("spinner", { loading: ariaLabel })
  return (
    <Loader2Icon role="status" aria-label={t.loading} className={cn("size-4 animate-spin motion-reduce:animate-none", className)} {...props} />
  )
}

export { Spinner }
